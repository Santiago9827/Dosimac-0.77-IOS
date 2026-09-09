import { create } from 'zustand';
import {
    FiltrosTareasMovimientos,
    crearFiltrosTareasIniciales,
} from './useFiltrosTareasMovimientosStore';

export type TipoFiltroSeccionHistorial =
    | 'todos'
    | 'gestacion'
    | 'maternidad';

export type FiltrosHistorialMovimientos =
    FiltrosTareasMovimientos & {
        tipoSeccion: TipoFiltroSeccionHistorial;
    };

export function crearFiltrosHistorialIniciales(): FiltrosHistorialMovimientos {
    return {
        ...crearFiltrosTareasIniciales(),
        tipoSeccion: 'todos',
    };
}

type FiltrosHistorialMovimientosStore = {
    filtrosHistorial: FiltrosHistorialMovimientos;
    aplicarFiltrosHistorial: (
        filtros: FiltrosHistorialMovimientos
    ) => void;
    restablecerFiltrosHistorial: () => void;
};

export const useFiltrosHistorialMovimientosStore =
    create<FiltrosHistorialMovimientosStore>((set) => ({
        filtrosHistorial: crearFiltrosHistorialIniciales(),

        aplicarFiltrosHistorial: (filtros) => {
            set({
                filtrosHistorial: {
                    ...filtros,
                },
            });
        },

        restablecerFiltrosHistorial: () => {
            set({
                filtrosHistorial:
                    crearFiltrosHistorialIniciales(),
            });
        },
    }));