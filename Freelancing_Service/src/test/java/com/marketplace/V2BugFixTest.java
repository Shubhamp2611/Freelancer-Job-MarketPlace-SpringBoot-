package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.marketplace.auth.AuthService;
import com.marketplace.contract.Contract;

class V2BugFixTest {

    @Test
    void setFreelancerRatingValidatesFreelancerRatingNotClientRating() {
        Contract contract = new Contract();
        contract.setClientRating(5);

        assertThrows(IllegalArgumentException.class, () -> contract.setFreelancerRating(0));
        assertThrows(IllegalArgumentException.class, () -> contract.setFreelancerRating(6));

        contract.setFreelancerRating(4);
        assertEquals(4, contract.getFreelancerRating());
    }

    @Test
    void resetPasswordRejectsPasswordsShorterThanEightChars() {
        AuthService authService = new AuthService(null, null, null, null, null, null, null);

        RuntimeException ex = assertThrows(RuntimeException.class, () -> authService.resetPassword("tok", "1234567"));
        assertTrue(ex.getMessage().contains("at least 8 characters"));
    }
}
