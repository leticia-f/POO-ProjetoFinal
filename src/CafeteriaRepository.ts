import type { Cafeteria } from "../domain/Cafeteria.ts";

export interface CafeteriaRepository{
    sakvar(cafeteria: Cafeteria): Promise<number>;
    carregar(id: number): Promise<Cafeteria>;
    listar(): Promise<number[]>;
}