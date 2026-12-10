import { describe, it, expect } from 'vitest';
import { exportBackup, parseBackup, toCSV } from './backup';
import type { BackupData } from './backup';

const data: BackupData = {
  categories: [{ id: 'mercado', name: 'Mercado', type: 'out', emoji: '🛒', color: '#000', hidden: false, order: 1 }],
  entries: [{ id: 'a', type: 'out', amount: 123456, categoryId: 'mercado', date: '2026-12-10', note: 'feira; frutas', createdAt: 1 }],
  recurrings: [],
};

describe('backup', () => {
  it('ida e volta', () => expect(parseBackup(exportBackup(data))).toEqual(data));
  it('JSON de outro app é recusado', () =>
    expect(() => parseBackup('{"foo":1}')).toThrow('Arquivo de backup inválido'));
  it('texto qualquer é recusado', () =>
    expect(() => parseBackup('não é json')).toThrow('Arquivo de backup inválido'));
  it('lançamento sem valor é recusado', () => {
    const bad = JSON.parse(exportBackup(data));
    delete bad.entries[0].amount;
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('Arquivo de backup inválido');
  });
});

describe('toCSV', () => {
  it('usa ; e vírgula decimal, saída negativa', () => {
    const csv = toCSV(data.entries, data.categories);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('Data;Tipo;Categoria;Descrição;Valor');
    expect(lines[1]).toBe('10/12/2026;Saída;Mercado;"feira; frutas";-1234,56');
  });
});
