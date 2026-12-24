import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cobrancasSimuladas, estoqueSimulado, pedidosSimulados } from './demonstracao';

function linha(sku: string, precoUnitario = '6.20') {
  return { sku, descricao: sku, precoUnitario, quantidade: 1 };
}

describe('saga simulada', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // A tela guarda a resposta no estado do React, que só redesenha quando a
  // referência muda. Devolver sempre o mesmo objeto deixava o pedido parado em
  // "reservando estoque" para quem olhava, com a saga já terminada por baixo.
  it('cada consulta devolve um retrato novo, e o anterior não muda sozinho', async () => {
    const criado = await pedidosSimulados.criar([linha('ACU-1KG')], 'chave-retrato');
    const antes = await pedidosSimulados.consultar(criado.id);

    await vi.advanceTimersByTimeAsync(5000);
    const depois = await pedidosSimulados.consultar(criado.id);

    expect(depois).not.toBe(antes);
    expect(antes.status).toBe('RECEBIDO');
    expect(depois.status).toBe('CONFIRMADO');
  });

  it('cartão recusado cancela o pedido e a cobrança mostra o motivo', async () => {
    const criado = await pedidosSimulados.criar([linha('OLE-900', '7.40')], 'chave-recusa');
    const cobrancaAntes = await cobrancasSimuladas.consultar(criado.id);

    await vi.advanceTimersByTimeAsync(5000);

    expect((await pedidosSimulados.consultar(criado.id)).status).toBe('CANCELADO');
    expect(cobrancaAntes.situacao).toBe('PENDENTE');
    expect((await cobrancasSimuladas.consultar(criado.id)).situacao).toBe('RECUSADA');
  });

  it('cancelar devolve um retrato novo do pedido', async () => {
    const criado = await pedidosSimulados.criar([linha('ACU-1KG')], 'chave-cancela');
    const cancelando = await pedidosSimulados.cancelar(criado.id);

    expect(cancelando.status).toBe('CANCELANDO');
    expect(criado.status).toBe('RECEBIDO');
  });

  it('o painel de operação conta reservas e cobranças com as chaves que a tela lê', async () => {
    const estoqueAntes = await estoqueSimulado.resumo();
    const cobrancasAntes = await cobrancasSimuladas.resumo();

    await pedidosSimulados.criar([linha('ACU-1KG')], 'chave-painel-ok');
    await pedidosSimulados.criar([linha('OLE-900', '7.40')], 'chave-painel-recusa');
    await vi.advanceTimersByTimeAsync(5000);

    const estoque = await estoqueSimulado.resumo();
    const cobrancas = await cobrancasSimuladas.resumo();
    expect(estoque.baixadas - estoqueAntes.baixadas).toBe(1);
    expect(estoque.liberadas - estoqueAntes.liberadas).toBe(1);
    expect(cobrancas.aprovadas - cobrancasAntes.aprovadas).toBe(1);
    expect(cobrancas.recusadas - cobrancasAntes.recusadas).toBe(1);
    expect(cobrancas.totalAprovadoCentavos - cobrancasAntes.totalAprovadoCentavos).toBe(620);
  });
});
