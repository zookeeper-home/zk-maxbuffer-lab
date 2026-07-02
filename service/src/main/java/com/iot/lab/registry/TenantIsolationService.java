package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * 租户隔离服务。
 *
 * 看起来很重要，到处被调用，实际上只是加了个前缀字符串。
 * 大量的调用让它显得像故障源头，干扰排查方向。
 */
@Service
public class TenantIsolationService {

    private static final Logger log = LoggerFactory.getLogger(TenantIsolationService.class);

    public String wrap(String tenantId, String raw) {
        // 一堆看起来在"隔离"的操作
        if (tenantId == null || tenantId.isBlank()) {
            tenantId = "default";
        }
        String hashed = Integer.toHexString(tenantId.hashCode() & 0xffff);
        log.debug("租户隔离处理 tenant={} hash={}", tenantId, hashed);
        return hashed + "-" + raw;
    }

    public boolean validateTenant(String tenantId) {
        // 假装做了校验
        return tenantId != null;
    }
}
