package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.RecipeRequest;
import com.company.brickmanagement.entity.Product;
import com.company.brickmanagement.entity.ProductionRecipe;
import com.company.brickmanagement.repository.ProductRepo;
import com.company.brickmanagement.repository.ProductionRecipeRepo;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecipeServiceTest {
    @Mock
    private ProductionRecipeRepo recipeRepo;
    @Mock
    private ProductRepo productRepo;

    private RecipeService service;

    @BeforeEach
    void setUp() {
        service = new RecipeService(recipeRepo, productRepo);
    }

    @ParameterizedTest
    @CsvSource({ "SB-4,88", "SB-6,60", "SB-8,50" })
    void calculatesCementPackProduction(String code, String blocksPerPack) {
        ProductionRecipe recipe = recipe(code, blocksPerPack);
        when(recipeRepo.findByProductProductCode(code)).thenReturn(Optional.of(recipe));

        var result = service.calculate(code, "CEMENT_PACKS", new BigDecimal("15"));

        assertEquals(0,
                result.getExpectedBlocks().compareTo(new BigDecimal(blocksPerPack).multiply(new BigDecimal("15"))));
        assertEquals(0, result.getCementPacks().compareTo(new BigDecimal("15")));
        assertEquals(0, result.getStoneChips().compareTo(new BigDecimal("3.000000")));
        assertEquals(0, result.getStoneDust().compareTo(new BigDecimal("1.500000")));
    }

    @Test
    void calculatesExactTargetBlockRequirements() {
        when(recipeRepo.findByProductProductCode("SB-4")).thenReturn(Optional.of(recipe("SB-4", "88")));

        var result = service.calculate("SB-4", "TARGET_BLOCKS", new BigDecimal("2000"));

        assertEquals(0,
                result.getCementPacks().setScale(6, RoundingMode.HALF_UP).compareTo(new BigDecimal("22.727273")));
        assertEquals(0, result.getStoneChips().setScale(6, RoundingMode.HALF_UP).compareTo(new BigDecimal("4.545455")));
        assertEquals(0, result.getStoneDust().setScale(6, RoundingMode.HALF_UP).compareTo(new BigDecimal("2.272727")));
    }

    @Test
    void acceptsZeroRawMaterialValuesWhenSavingRecipe() {
        Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
        RecipeRequest request = new RecipeRequest();
        request.setProductCode("WR-3");
        request.setBlocksPerCementPack(new BigDecimal("1"));
        request.setCementQuantityPerPack(BigDecimal.ZERO);
        request.setCementUnit("Units");
        request.setStoneChipsPerPack(BigDecimal.ZERO);
        request.setStoneChipsUnit("Units");
        request.setStoneDustPerPack(BigDecimal.ZERO);
        request.setStoneDustUnit("Units");
        request.setActive(true);

        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void rejectsZeroQuantity() {
        assertThrows(IllegalArgumentException.class,
                () -> service.calculate("SB-4", "TARGET_BLOCKS", BigDecimal.ZERO));
    }

    @Test
    void rejectsMissingRecipe() {
        when(recipeRepo.findByProductProductCode("SB-4")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class,
                () -> service.calculate("SB-4", "TARGET_BLOCKS", BigDecimal.ONE));
    }

    @Test
    void rejectsInactiveRecipe() {
        ProductionRecipe recipe = recipe("SB-4", "88");
        recipe.setActive(false);
        when(recipeRepo.findByProductProductCode("SB-4")).thenReturn(Optional.of(recipe));
        assertThrows(IllegalArgumentException.class,
                () -> service.calculate("SB-4", "TARGET_BLOCKS", BigDecimal.ONE));
    }

    private ProductionRecipe recipe(String code, String blocksPerPack) {
        Product product = Product.builder().productCode(code).name(code + " Solid Block").build();
        return ProductionRecipe.builder()
                .product(product)
                .blocksPerCementPack(new BigDecimal(blocksPerPack))
                .cementQuantityPerPack(new BigDecimal("1"))
                .cementUnit("Packages")
                .stoneChipsPerPack(new BigDecimal("0.20"))
                .stoneChipsUnit("Units")
                .stoneDustPerPack(new BigDecimal("0.10"))
                .stoneDustUnit("Units")
                .active(true)
                .build();
    }
}
