import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cobrancasSimuladas, pedidosSimulados } from './demonstracao';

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
});
