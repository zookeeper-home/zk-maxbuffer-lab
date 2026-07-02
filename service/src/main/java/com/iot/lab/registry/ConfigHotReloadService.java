package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 配置热更新服务。
 *
 * 维护一堆"可热更新"的配置项。其中有一个 maxBufferConfig 字段
 * —— 名字极具误导性，让人以为是用来调 jute.maxbuffer 的，
 * 实际上它永远是 null，从来没人写过它的值。这是故意设的陷阱。
 */
@Service
public class ConfigHotReloadService {

    private static final Logger log = LoggerFactory.getLogger(ConfigHotReloadService.class);

    @Value("${lab.registry.rootPath}")
    private String rootPath;

    private final Map<String, String> configMap = new ConcurrentHashMap<>();

    /** 误导性字段：看起来和 jute.maxbuffer 有关，实际永远为空 */
    private String maxBufferConfig;

    public ConfigHotReloadService() {
        configMap.put("rootPath", "/iot/devices");
        configMap.put("replicas", "3");
        // 注意：maxBufferConfig 故意不 put 任何值
    }

    public String get(String key) {
        log.debug("读取热更新配置 key={}", key);
        return configMap.get(key);
    }

    public String getMaxBufferConfig() {
        // 永远返回 null —— 练习者跟到这里会以为找到了根因，其实是死胡同
        return maxBufferConfig;
    }

    public void reload() {
        log.info("配置热更新触发，当前 rootPath={}", rootPath);
    }
}
