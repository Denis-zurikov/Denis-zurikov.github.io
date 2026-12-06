# Интеграции Future CAPTCHA

| Проект | Что подключается | Конфигурация |
|---|---|---|
| CrowdSec Security Engine | Чтение событий выдачи, определение повторного превышения квоты по IP | [acquisition, parser, scenario](crowdsec/) |
| BunkerWeb | HTTPS-прокси перед API и виджетом, опционально применение решений CrowdSec через штатный bouncer | [настройки сервиса](bunkerweb/service.env), [подключение LAPI](bunkerweb/crowdsec.env.example) |
| Fail2ban | Фильтр журнала и jail для повторных превышений | [filter и jail](fail2ban/) |
| Traefik | Docker router, сеть и TLS для отдельного домена капчи | [Compose override](traefik/compose.override.yaml) |
| Nginx | TLS virtual host для инсталляции на одном хосте | [captcha.conf](nginx/captcha.conf) |
| Caddy | Отдельный домен с автоматическим HTTPS | [Caddyfile](caddy/Caddyfile) |

Виджет по-прежнему подключается в форму, а её backend вызывает `/v1/verify`. BunkerWeb публикует этот сервис и может блокировать адреса из LAPI. Подмена встроенного antibot-челленджа BunkerWeb или captcha-remediation чужого bouncer этими настройками не производится.

## IP посетителя

По умолчанию квота привязана к TCP-адресу подключения. За прокси добавьте в `.env` **фактический** IP прокси, видимый процессу капчи, например `CAPTCHA_TRUSTED_PROXIES=172.28.0.2/32`. Это пример, адрес вашей сети будет другим. Допускаются IPv4, IPv6 и несколько узких CIDR через запятую. Поддерживаемая конфигурация Uvicorn — с `--no-proxy-headers`, как в Dockerfile. Разбор цепочки делает сам сервис.

На внешнем прокси перезаписывайте X-Forwarded-For адресом его TCP-клиента. В цепочке доверенных прокси каждый следующий добавляет адрес предыдущего соединения. Сервис читает цепочку справа до первого недоверенного IP. Если доверенный прокси не передал корректный адрес, запросы делят квоту по peer, а запись для блокировки не создаётся. Изолируйте вход к порту 8000 и ограничьте доверие только адресами прокси. При публикации через Docker loopback-порт приложение может видеть адрес шлюза Docker, а не 127.0.0.1. Перед включением блокировок проверьте реальную топологию. Если перед вашим прокси есть CDN, сначала настройте получение клиентского IP только из доверенной сети этого CDN.

## Журнал для CrowdSec и Fail2ban

Журнал включается явно. Для Compose на Linux создайте каталог с правом записи для UID 10001, затем подключите overlay:

```sh
sudo install -d -o 10001 -g 10001 -m 0750 /var/log/future-captcha
sudo touch /var/log/future-captcha/security.log
sudo chown 10001:10001 /var/log/future-captcha/security.log
sudo chmod 0600 /var/log/future-captcha/security.log
docker compose -f compose.yaml -f integrations/compose.audit.yaml up -d --build
```

При запуске без Compose задайте `CAPTCHA_AUDIT_LOG` абсолютным путём к файлу. Дайте читателю CrowdSec/Fail2ban доступ к файлу и каталогу. Для контейнерного агента примонтируйте каталог по тому же пути с `:ro`. Приложение открывает файл при каждой записи, поэтому после обычной ротации достаточно сохранить владельца и права; перезапуск не требуется.

Формат содержит UTC, постоянный тип события и IP. Один адрес создаёт запись при первом отказе в каждом минутном окне. Стандартная квота — 30 заданий за минуту:

```text
2026-12-06T09:00:00Z future-captcha event=challenge_rate_limited source_ip=192.0.2.23
```

Неверные ответы, успешные решения и обращения к серверному verify в журнал не попадают. Вызов verify обычно приходит с сервера формы, а журнал отражает адрес посетителя при выдаче. У пользователей общей сети может быть один внешний IP: подберите пороги по своему трафику. Задайте срок хранения IP в политике ротации.

### CrowdSec

1. Скопируйте `acquisition.yaml` в `/etc/crowdsec/acquis.d/future-captcha.yaml`, `parser.yaml` в `/etc/crowdsec/parsers/s01-parse/future-captcha.yaml`, `scenario.yaml` в `/etc/crowdsec/scenarios/future-captcha.yaml`. Для файлового источника используется штатный raw parser non-syslog.
2. Проверьте конфигурацию и разбор отдельной строки. В выводе должны быть `source_ip=192.0.2.23` и `log_type=future_captcha_quota`:

   ```sh
   crowdsec -t
   cscli explain --log '2026-12-06T09:00:00Z future-captcha event=challenge_rate_limited source_ip=192.0.2.23' --type future-captcha -v
   ```

3. Перезагрузите конфигурацию Security Engine. Сценарий группирует записи по IP: capacity 3, leakspeed 5 минут, blackhole 10 минут. Проверяйте сигналы через `cscli alerts list`, решения — через `cscli decisions list`. Профили LAPI определяют действие и длительность; реально исполняет блокировку установленный bouncer.

### BunkerWeb + CrowdSec

Примените [параметры](bunkerweb/service.env) **к отдельному виртуальному хосту капчи** в панели или через конфигурацию scheduler. Замените имя домена, включите TLS и соедините контейнеры BunkerWeb и captcha общей сетью с DNS-именем captcha. Значения X-Forwarded-For и X-Forwarded-Proto в настройках заголовков содержат буквальные переменные nginx; при записи непосредственно в docker-compose экранируйте их как `$$remote_addr` и `$$scheme`.

Для блокировок выполните `cscli bouncers add future-captcha-bunkerweb` на стороне CrowdSec и передайте полученный ключ в `CROWDSEC_API_KEY` на стороне BunkerWeb. Остальные настройки в [примере LAPI](bunkerweb/crowdsec.env.example). URL LAPI должен быть доступен только в доверенной сети или по защищённому соединению. Не путайте ключ bouncer с CAPTCHA_SECRET.

На этом виртуальном хосте сохраните Content-Security-Policy upstream с вашим списком `frame-ancestors`; принудительный SAMEORIGIN помешает междоменному iframe. Сторонний сайт должен иметь возможность загрузить embed.js. После включения проверьте `curl -sD - -o /dev/null https://captcha.example.org/widget`: ожидается разрешённый origin формы в CSP. Завершите проверку реальной формы с другого разрешённого origin, включая POST на выдачу задания и отправку proof.

### Fail2ban

Скопируйте фильтр в `/etc/fail2ban/filter.d/future-captcha.conf`, а `jail.local` в `/etc/fail2ban/jail.d/future-captcha.local`. Для предварительной проверки:

```sh
fail2ban-regex /var/log/future-captcha/security.log /etc/fail2ban/filter.d/future-captcha.conf
fail2ban-client -t
```

После перезагрузки конфигурации смотрите `fail2ban-client status future-captcha`. Jail рассчитан на 4 события одного адреса за 10 минут, бан на 10 минут. Настройте banaction на узле, который видит реальные внешние соединения. За CDN или на Docker-хосте обычная цепочка INPUT может не видеть нужный трафик. В таких инсталляциях удобнее применять решения непосредственно на reverse proxy.

## Остальные прокси

- **Traefik.** Для примера нужны существующие Docker provider, entrypoint websecure и ACME resolver. Создайте сеть captcha-edge, подключите к ней Traefik, задайте CAPTCHA_HOST и TRAEFIK_RESOLVER. Запуск: `docker compose -f compose.yaml -f integrations/traefik/compose.override.yaml up -d --build`. Для журнала добавьте ещё `-f integrations/compose.audit.yaml` перед up. Доверяйте адресу Traefik в этой сети. Не включайте forwardedHeaders.insecure на публичном entrypoint.
- **Nginx.** Укажите домен и файлы сертификата в [конфигурации](nginx/captcha.conf). Для Nginx на том же хосте backend доступен по 127.0.0.1:8000. Проверьте `nginx -t` перед reload.
- **Caddy.** Замените домен в [Caddyfile](caddy/Caddyfile) и проверьте `caddy validate --config /etc/caddy/Caddyfile`. Для Caddy внутри контейнера укажите `captcha:8000` в общей сети вместо loopback.

Настройте CAPTCHA_ORIGINS доменом **формы**. Выполните по одной пробной отправке из разрешённой формы, убедитесь в приёме первого решения и отказе при его повторном использовании. Веб-страница на GitHub Pages остаётся демонстрацией; эти профили применяются к вашему self-hosted серверу.

## Документация проектов

- [Сценарии CrowdSec](https://docs.crowdsec.net/docs/log_processor/scenarios/create/) и [проверка через cscli explain](https://docs.crowdsec.net/u/user_guides/cscli_explain/)
- [Настройки BunkerWeb](https://docs.bunkerweb.io/latest/features/)
- [Traefik Docker provider](https://doc.traefik.io/traefik/providers/docker/), [Nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html), [Caddy reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
- [Формат Fail2ban jail](https://github.com/fail2ban/fail2ban/blob/master/man/jail.conf.5)
