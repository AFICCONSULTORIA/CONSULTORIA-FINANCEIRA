import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ADMIN_PAGE_SIZE, paginateItems, buildPageNumbers } from '../src/utils/pagination.ts';

describe('pagination utils (15 por página)', () => {
  it('usa 15 como tamanho padrão da página no Admin', () => {
    assert.equal(DEFAULT_ADMIN_PAGE_SIZE, 15);
  });

  it('divide 38 clientes corretamente em 3 páginas (15, 15, 8)', () => {
    const clients = Array.from({ length: 38 }, (_, i) => ({ id: i + 1 }));

    const p1 = paginateItems(clients, 1);
    assert.equal(p1.items.length, 15);
    assert.equal(p1.startIndex, 1);
    assert.equal(p1.endIndex, 15);
    assert.equal(p1.totalPages, 3);
    assert.equal(p1.hasPrev, false);
    assert.equal(p1.hasNext, true);

    const p2 = paginateItems(clients, 2);
    assert.equal(p2.items.length, 15);
    assert.equal(p2.startIndex, 16);
    assert.equal(p2.endIndex, 30);
    assert.equal(p2.hasPrev, true);
    assert.equal(p2.hasNext, true);

    const p3 = paginateItems(clients, 3);
    assert.equal(p3.items.length, 8);
    assert.equal(p3.startIndex, 31);
    assert.equal(p3.endIndex, 38);
    assert.equal(p3.hasPrev, true);
    assert.equal(p3.hasNext, false);
  });

  it('garante limites seguros para lista vazia e páginas fora do intervalo', () => {
    const empty = paginateItems([], 4);
    assert.equal(empty.page, 1);
    assert.equal(empty.totalPages, 1);
    assert.equal(empty.startIndex, 0);
    assert.equal(empty.endIndex, 0);

    const small = paginateItems([1, 2, 3], 99);
    assert.equal(small.page, 1);
    assert.equal(small.items.length, 3);
  });

  it('gera reticências corretamente quando há muitas páginas', () => {
    assert.deepEqual(buildPageNumbers(1, 4), [1, 2, 3, 4]);
    assert.deepEqual(buildPageNumbers(5, 10), [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  });
});
