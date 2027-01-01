package br.com.feira.pagamentos.api;

import br.com.feira.pagamentos.infraestrutura.persistencia.CobrancaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Cobrança que não existe é erro de quem pediu, e não do serviço.
 *
 * <p>O estoque teve este mesmo defeito corrigido em 02/11/2026, e a cópia dele
 * aqui ficou para trás até ser achada por análise de variantes.
 */
@DisplayName("API de cobranças")
class CobrancaControllerTest {

    private final CobrancaRepository cobrancas = mock(CobrancaRepository.class);
    private MockMvc mvc;

    @BeforeEach
    void montar() {
        mvc = MockMvcBuilders.standaloneSetup(new CobrancaController(cobrancas)).build();
    }

    @Test
    @DisplayName("cobrança que não existe responde 404")
    void cobrancaInexistente() throws Exception {
        var pedido = UUID.randomUUID();
        when(cobrancas.findById(pedido)).thenReturn(Optional.empty());

        mvc.perform(get("/api/v1/cobrancas/" + pedido)).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("identificador que não é UUID responde 400")
    void identificadorInvalido() throws Exception {
        mvc.perform(get("/api/v1/cobrancas/nao-e-uuid")).andExpect(status().isBadRequest());
    }
}
