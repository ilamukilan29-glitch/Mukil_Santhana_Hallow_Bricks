package com.company.brickmanagement;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import org.springframework.beans.factory.annotation.Autowired;

@SpringBootApplication
@EnableTransactionManagement
public class BrickManagementApplication implements CommandLineRunner {

    @Autowired
    private com.company.brickmanagement.repository.UserRepo userRepo;

    public static void main(String[] args) {
        SpringApplication.run(BrickManagementApplication.class, args);
    }

    @Override
    public void run(String... args) throws Exception {
        userRepo.findByUsername("Muthumari").ifPresent(user -> {
            user.setPassword(new BCryptPasswordEncoder().encode("9790070808"));
            userRepo.save(user);
            System.out.println("==================================================");
            System.out.println("DATABASE ADMIN USER PASSWORD UPDATED IN MYSQL!");
            System.out.println("==================================================");
        });
    }
}
