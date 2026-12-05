import type { Cafeteria } from "../domain/Cafeteria.ts";

export interface CafeteriaRepository{
    salvar(cafeteria: Cafeteria): Promise<number>;
    carregar(id: number): Promise<Cafeteria>;
    listar(): Promise<number[]>;
}