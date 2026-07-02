package com.iot.lab.config;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.AppenderBase;
import jakarta.annotation.PostConstruct;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 内存日志缓冲 —— 给前端"日志流"展示用。
 * 启动时把自己挂成一个 logback appender，捕获所有日志。
 */
@Component
public class LogBuffer extends AppenderBase<ILoggingEvent> {

    private static final int MAX = 500;
    private final List<Entry> buffer = Collections.synchronizedList(new ArrayList<>(MAX));
    private final AtomicLong seq = new AtomicLong();

    @PostConstruct
    public void attach() {
        LoggerContext ctx = (LoggerContext) LoggerFactory.getILoggerFactory();
        this.setContext(ctx);
        this.setName("LOG_BUFFER");
        this.start();
        Logger root = ctx.getLogger(org.slf4j.Logger.ROOT_LOGGER_NAME);
        root.addAppender(this);
    }

    @Override
    protected void append(ILoggingEvent event) {
        Entry e = new Entry(
                seq.incrementAndGet(),
                event.getTimeStamp(),
                event.getLevel().toString(),
                event.getLoggerName(),
                event.getFormattedMessage()
        );
        synchronized (buffer) {
            buffer.add(e);
            if (buffer.size() > MAX) {
                buffer.remove(0);
            }
        }
    }

    /** 取 sinceSeq 之后的所有日志；sinceSeq<=0 则取最近全部 */
    public List<Entry> drain(long sinceSeq) {
        synchronized (buffer) {
            List<Entry> r = new ArrayList<>();
            for (Entry e : buffer) {
                if (e.seq > sinceSeq) {
                    r.add(e);
                }
            }
            return r;
        }
    }

    public long lastSeq() {
        return seq.get();
    }

    public static class Entry {
        public final long seq;
        public final long ts;
        public final String level;
        public final String logger;
        public final String message;

        Entry(long seq, long ts, String level, String logger, String message) {
            this.seq = seq;
            this.ts = ts;
            this.level = level;
            this.logger = logger;
            this.message = message;
        }
    }
}
