package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.ProductionRequest;
import com.company.brickmanagement.entity.Product;
import com.company.brickmanagement.entity.Production;
import com.company.brickmanagement.entity.ProductStockTransaction;
import com.company.brickmanagement.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductionServiceTest {
    @Mock
    private ProductionRepo productionRepo;
    @Mock
    private ProductRepo productRepo;
    @Mock
    private RawMaterialRepo rawMaterialRepo;
    @Mock
    private RawMaterialTransactionRepo materialTransactionRepo;
    @Mock
    private ProductStockTransactionRepo productStockTransactionRepo;
    @Mock
    private ProductRecipeLineRepo recipeLineRepo;
    @Mock
    private ProductionRecipeRepo productionRecipeRepo;

    private ProductionService service;

    @BeforeEach
    void setUp() {
        service = new ProductionService(
                productionRepo,
                productRepo,
                rawMaterialRepo,
                materialTransactionRepo,
                productStockTransactionRepo,
                recipeLineRepo,
                productionRecipeRepo);
    }

    @Test
    void allowsProductionWithoutRecipeForNonSolidProducts() {
        Product product = Product.builder()
                .id(11L)
                .productCode("WR-3")
                .name("Concrete Well Ring 3 Feet")
                .category("CONCRETE WELL RINGS")
                .unit("Piece")
                .sellingPrice(new BigDecimal("2500.00"))
                .minimumStock(30)
                .active(true)
                .build();

        ProductionRequest request = new ProductionRequest();
        request.setDate(LocalDate.of(2026, 9, 1));
        request.setProductCode("WR-3");
        request.setQuantity(12);
        request.setNotes("Manual well ring production");

        when(productRepo.findByProductCode("WR-3")).thenReturn(Optional.of(product));
        when(productionRepo.save(any(Production.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(productStockTransactionRepo.save(any(ProductStockTransaction.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.createProduction(request);

        assertEquals("WR-3", response.getProductCode());
        assertEquals(12, response.getQuantity());
        assertNotNull(response.getUsages());
        assertTrue(response.getUsages().isEmpty());
        verify(productStockTransactionRepo).save(any(ProductStockTransaction.class));
        verifyNoInteractions(rawMaterialRepo);
    }
}
