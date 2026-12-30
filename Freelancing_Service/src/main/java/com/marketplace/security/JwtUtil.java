package com.marketplace.security;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Arrays;
import java.util.Date;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;

@Component 
public class JwtUtil{
	private static final Logger log = LoggerFactory.getLogger(JwtUtil.class);

	private final Key key;
	private final long expirationTime;

	public JwtUtil(
			@Value("${jwt.secret:}") String secret,
			@Value("${jwt.expiration-ms:86400000}") long expirationTime,
			Environment environment) {
		this.expirationTime = expirationTime;
		boolean isDev = Arrays.asList(environment.getActiveProfiles()).contains("dev");
		if (secret != null && secret.length() >= 32) {
			this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
		} else if (isDev) {
			log.warn("jwt.secret is not set or < 32 chars in dev profile; generating ephemeral HS256 key");
			this.key = Keys.secretKeyFor(SignatureAlgorithm.HS256);
		} else {
			throw new IllegalStateException("jwt.secret must be set and at least 32 characters unless 'dev' profile is active");
		}
	}

	public String generateToken(String email) { 
		return Jwts.builder() 
			   .setSubject(email) 
			   .setIssuedAt(new Date()) 
			   .setExpiration(new Date(System.currentTimeMillis() + expirationTime)) 
			   .signWith(key) 
			   .compact(); 
		} 
	public String extractEmail(String token) { 
		return Jwts.parserBuilder() 
				.setSigningKey(key) 
				.build() 
				.parseClaimsJws(token) 
				.getBody() .getSubject(); 
		} 
	public boolean validateToken(String token) { 
		try { 
			Jwts.parserBuilder() 
			.setSigningKey(key) 
			.build() 
			.parseClaimsJws(token); 
			return true; 
			} catch (JwtException e) { 
				return false; 
				} 
		} 
}