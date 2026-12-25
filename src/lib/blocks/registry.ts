// ====================================================================
// BLOCK REGISTRY - Brix CMS
// ====================================================================
// Equivalente TypeScript al BlockRegistry.cs de .NET
// Registra y descubre tipos de bloques disponibles en el sistema
// ====================================================================

import type { BlockDefinition } from './types';

const _registry = new Map<string, BlockDefinition>();

/** Registra un tipo de bloque en el sistema */
export function registerBlock(def: BlockDefinition): void {
  _registry.set(def.type, def);
}

/** Obtiene la definición de un tipo de bloque por su nombre */
export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return _registry.get(type);
}

/** Devuelve todos los bloques registrados. Por defecto oculta los marcados `hidden:true`
 *  (sustituidos por otro tipo). Pasa `{ includeHidden: true }` desde donde se necesite
 *  el registro completo (renderizado, base de conocimiento de la IA). */
export function getAllBlockDefinitions(opts: { includeHidden?: boolean } = {}): BlockDefinition[] {
  const all = Array.from(_registry.values());
  return opts.includeHidden ? all : all.filter(d => !d.hidden);
}

/** Devuelve los bloques agrupados por categoría. Los bloques ocultos se excluyen
 *  por defecto para que el selector de bloques del editor no los muestre. */
export function getBlocksByCategory(opts: { includeHidden?: boolean } = {}): Record<string, BlockDefinition[]> {
  const result: Record<string, BlockDefinition[]> = {};
  for (const def of _registry.values()) {
    if (def.hidden && !opts.includeHidden) continue;
    if (!result[def.category]) result[def.category] = [];
    result[def.category].push(def);
  }
  return result;
}

/** Comprueba si un tipo de bloque está registrado */
export function isBlockRegistered(type: string): boolean {
  return _registry.has(type);
}

/** Devuelve solo los nombres de los bloques registrados */
export function getRegisteredBlockTypes(): string[] {
  return Array.from(_registry.keys());
}
