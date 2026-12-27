package com.example.otp;

import kh.com.coolapp.otp.Client;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class Application {
  public static void main(String[] args) {
    SpringApplication.run(Application.class, args);
  }

  /** One client for the whole app. It is thread-safe and reuses connections. */
  @Bean
  Client coolAppOtp(@Value("${coolapp.otp.key-id}") String keyId,
                    @Value("${coolapp.otp.secret}") String secret,
                    @Value("${coolapp.otp.base-url}") String baseUrl) {
    return new Client(keyId, secret, baseUrl);
  }
}
