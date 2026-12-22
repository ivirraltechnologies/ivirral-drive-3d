package com.ivirral.drive.exception;

import org.springframework.http.HttpStatus;

public class IntegrationNotConfiguredException extends ApiException {
    public IntegrationNotConfiguredException(String code, String message) {
        super(HttpStatus.SERVICE_UNAVAILABLE, code, message);
    }
}
