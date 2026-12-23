-- IVIRRAL DRIVE — Missed-Call Auto-Reply (Normal SMS + WhatsApp) Schema

CREATE TABLE IF NOT EXISTS missed_call_settings (
    id BIGINT PRIMARY KEY,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    client_business_phone VARCHAR(32) NOT NULL,
    booking_website_url VARCHAR(500) NOT NULL,
    sms_template TEXT NOT NULL,
    whatsapp_template TEXT NOT NULL,
    send_sms TINYINT(1) NOT NULL DEFAULT 1,
    send_whatsapp TINYINT(1) NOT NULL DEFAULT 1,
    cooldown_minutes INT NOT NULL DEFAULT 10,
    updated_at DATETIME(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO missed_call_settings (
    id, enabled, client_business_phone, booking_website_url,
    sms_template, whatsapp_template, send_sms, send_whatsapp, cooldown_minutes, updated_at
) VALUES (
    1,
    1,
    '+91 22 4890 2026',
    'http://localhost:5173/book',
    'Sorry, I was not able to attend your call. Please check live availability and book your vehicle online here: {{bookingUrl}} — IVIRRAL DRIVE',
    'Hello{{callerGreeting}}, sorry I was not able to attend your call. You can check live vehicle availability, pricing, and book your order directly on our website: {{bookingUrl}} — IVIRRAL DRIVE',
    1,
    1,
    10,
    UTC_TIMESTAMP(6)
) ON DUPLICATE KEY UPDATE id = VALUES(id);

CREATE TABLE IF NOT EXISTS missed_call_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    caller_phone VARCHAR(32) NOT NULL,
    caller_name VARCHAR(120),
    receiver_phone VARCHAR(32),
    provider VARCHAR(40) NOT NULL,
    external_call_id VARCHAR(120),
    call_status VARCHAR(40) NOT NULL,
    booking_url_sent VARCHAR(500) NOT NULL,
    sms_message TEXT,
    whatsapp_message TEXT,
    sms_status VARCHAR(32) NOT NULL,
    whatsapp_status VARCHAR(32) NOT NULL,
    sms_provider_response VARCHAR(500),
    whatsapp_provider_response VARCHAR(500),
    created_at DATETIME(6) NOT NULL,
    INDEX idx_missed_calls_caller_time (caller_phone, created_at),
    INDEX idx_missed_calls_ext_id (external_call_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
