"""Resolve a visitor across explicitly trusted hops and emit optional security events."""
from datetime import datetime, timezone
from ipaddress import ip_address, ip_network
import logging
import os


def networks(value):
    result = tuple(ip_network(item.strip()) for item in value.split(",") if item.strip())
    if any(net.prefixlen == 0 for net in result):
        raise ValueError("Trust specific proxy addresses, not a default route")
    return result


def client_ip(peer, forwarded, trusted):
    try:
        addr = ip_address(peer)
        if not any(addr in net for net in trusted):
            return str(addr)
        hops = forwarded.split(",")
        if len(hops) > 16 or len(forwarded) > 1024:
            return None
        for hop in reversed(hops):
            addr = ip_address(hop.strip())
            if not any(addr in net for net in trusted):
                return str(addr)
    except ValueError:
        pass
    return None


def audit_quota(path, addr, now):
    if not path or not addr:
        return
    stamp = datetime.fromtimestamp(now, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    line = f"{stamp} future-captcha event=challenge_rate_limited source_ip={addr}\n"
    try:
        fd = os.open(path, os.O_APPEND | os.O_CREAT | os.O_WRONLY, 0o600)
        try:
            os.write(fd, line.encode("ascii"))
        finally:
            os.close(fd)
    except OSError:
        logging.getLogger(__name__).exception("Cannot append Future CAPTCHA security event")
