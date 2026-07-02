package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.concurrent.ThreadLocalRandom;

/**
 * 灰度路由服务。
 *
 * 决定设备走哪个"灰度组"。和故障毫无关系，但调用链里到处都是它，
 * 让人以为路由错了导致问题。
 */
@Service
public class GrayRouteService {

    private static final Logger log = LoggerFactory.getLogger(GrayRouteService.class);

    public String routeGroup(String deviceId) {
        int h = deviceId == null ? 0 : deviceId.hashCode();
        // 假装有 A/B/C 三个灰度组
        String group = switch (Math.floorMod(h, 3)) {
            case 0 -> "grayA";
            case 1 -> "grayB";
            default -> "grayC";
        };
        log.debug("灰度路由 device={} -> {}", deviceId, group);
        return group;
    }

    public boolean isGrayActive() {
        return ThreadLocalRandom.current().nextBoolean();
    }
}
