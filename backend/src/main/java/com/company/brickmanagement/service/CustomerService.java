package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.Customer;
import com.company.brickmanagement.repository.CustomerRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class CustomerService {
    private final CustomerRepo customerRepo;

    public CustomerService(CustomerRepo customerRepo) {
        this.customerRepo = customerRepo;
    }

    public List<Customer> getAllCustomers() {
        return customerRepo.findAll();
    }

    public Customer getCustomerById(Long id) {
        return customerRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with id: " + id));
    }

    public List<Customer> searchCustomers(String query) {
        return customerRepo.findByNameContainingIgnoreCaseOrPhoneContaining(query, query);
    }

    @Transactional
    public Customer saveCustomer(Customer customer) {
        return customerRepo.save(customer);
    }
}
