package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.concurrent.atomic.AtomicLong;

/**
 * 指标上报服务。
 *
 * 每隔一阵就往日志里吐 ConnectionLoss 相关的指标 —— 注意，
 * 这里偶尔会打印 ConnectionLoss 计数，但这是"上报模块自身"和 ZK
 * 断连后的统计，不是真正的故障点。强烈的干扰信号。
 */
@Service
public class MetricsReporter {

    private static final Logger log = LoggerFactory.getLogger(MetricsReporter.class);

    private final AtomicLong connectionLossCount = new AtomicLong();

    public void incrConnectionLoss() {
        long c = connectionLossCount.incrementAndGet();
        if (c % 10 == 0) {
            log.warn("[指标] connectionLoss 累计计数={}（这是上报模块自身的统计，未必是根因）", c);
        }
    }

    public long snapshot() {
        return connectionLossCount.get();
    }
}
