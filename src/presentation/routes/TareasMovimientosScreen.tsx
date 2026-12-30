import React from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    TextInput,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import {
    useNavigation,
    useFocusEffect,
} from '@react-navigation/native';
import {
    consultarConteosTareasMovimientoTodos,
    consultarHistorialMovimientoGestacion,
    consultarHistorialMovimientoMaternidad,
    consultarCorralesGestacion,
    consultarCorralesMaternidad,
    crearMapaCorralesPorId,
} from '../../stores/apiApp';
import {
    useFiltrosHistorialMovimientosStore,
    TipoFiltroSeccionHistorial,
} from '../../stores/useFiltrosHistorialMovimientosStore';
import {
    TipoFiltroMovimiento,
    TipoFiltroFecha,
    TipoFiltroCorral,
    TipoFiltroAnimal,
} from '../../stores/useFiltrosTareasMovimientosStore';
import { useTranslation } from 'react-i18next';



const TopTab = createMaterialTopTabNavigator();

const BG = '#F6F8FC';
const CARD = '#FFFFFF';
const TEXT = '#0F172A';
const MUTED = '#64748B';
const BORDER = '#E2E8F0';
const PURPLE = '#4C1D95';
const BLUE = '#2563EB';
const GREEN = '#0F766E';
const ORANGE = '#EA580C';

// Color de SALIDA: azul acero, combina con el fondo verde azulado (igual que Android)
const SALIDA = '#2F6CA3';
const SALIDA_SOFT = '#EDF4FB';
const SALIDA_BORDER = '#A9C8E6';

// Verde azulado para tarjetas, pestañas y barra de filtros/orden (igual que Android)
const TEAL = '#0E7C86';
const TEAL_DARK = '#0B4F56';
const TEAL_SOFT = '#E6F3F4';
const TEAL_SOFT2 = '#D6EDEF';
const TEAL_BORDER = '#C4E2E5';
const TEAL_BORDER_ACTIVE = '#8CC7CC';

/*
 * Fondo degradado igual que Android (sin librerías):
 * franjas finas solapadas, de verde azulado oscuro a verde agua suave.
 */
const GRADIENT_STOPS: [number, string][] = [
    [0, '#0A5F67'],
    [0.35, '#0E7C86'],
    [0.7, '#4FA6AD'],
    [1, '#8CC7CC'],
];

const hexToRgb = (hex: string) => {
    const h = hex.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

const colorAt = (p: number) => {
    for (let i = 0; i < GRADIENT_STOPS.length - 1; i++) {
        const [p1, c1] = GRADIENT_STOPS[i];
        const [p2, c2] = GRADIENT_STOPS[i + 1];
        if (p >= p1 && p <= p2) {
            const k = (p - p1) / (p2 - p1);
            const a = hexToRgb(c1);
            const b = hexToRgb(c2);
            const rgb = a.map((v, j) => Math.round(v + (b[j] - v) * k));
            return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        }
    }
    return GRADIENT_STOPS[GRADIENT_STOPS.length - 1][1];
};

const GRADIENT_STEPS = 140;
const STRIP = 100 / GRADIENT_STEPS;
const GRADIENT_STRIPS = Array.from({ length: GRADIENT_STEPS }, (_, i) => ({
    color: colorAt(i / (GRADIENT_STEPS - 1)),
    top: `${i * STRIP}%`,
    height: `${STRIP * 2}%`,
}));

const GradientBackground = () => (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {GRADIENT_STRIPS.map((g, i) => (
            <View
                key={i}
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: g.top as any,
                    height: g.height as any,
                    backgroundColor: g.color,
                }}
            />
        ))}
    </View>
);

type ConteoMovimiento = {
    entrada: number;
    salida: number;
};

type ConteosPantalla = {
    gestacion: ConteoMovimiento;
    maternidad: ConteoMovimiento;
};

const conteosIniciales: ConteosPantalla = {
    gestacion: {
        entrada: 0,
        salida: 0,
    },
    maternidad: {
        entrada: 0,
        salida: 0,
    },
};

type HistorialMovimiento = {
    id: string;
    tipoOperacion:
    | 'Entrada'
    | 'Salida'
    | 'Traslado Entrada'
    | 'Traslado Salida';
    seccion: 'Gestación' | 'Maternidad';
    idAnimal: string;
    crotal: string;
    corral: string;
    fecha: string;
    fechaRealizado: string;
    horaRealizado: string;
    fechaRealizadoOrden: number;
};
type TipoOrdenHistorial =
    | 'fecha'
    | 'corral'
    | 'idAnimal';



// type TipoFiltroFechaHistorial =
//     | 'todas'
//     | 'hoy'
//     | 'ayer'
//     | 'concreta'; 

function formatearFechaHistorialDate(fecha: Date): string {
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = String(fecha.getFullYear());

    return `${dia}/${mes}/${anio}`;
}

function obtenerFechaHoyHistorial(): string {
    return formatearFechaHistorialDate(new Date());
}



function normalizarFechaHistorial(fecha: string): string {
    const texto = String(fecha ?? '').trim();

    const formatoGuion = texto.match(
        /^(\d{2})-(\d{2})-(\d{2}|\d{4})$/
    );

    if (formatoGuion) {
        const [, dia, mes, anio] = formatoGuion;

        const anioNormalizado =
            anio.length === 2
                ? `20${anio}`
                : anio;

        return `${dia}/${mes}/${anioNormalizado}`;
    }

    const formatoBarra = texto.match(
        /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/
    );

    if (formatoBarra) {
        const [, dia, mes, anio] = formatoBarra;

        const anioNormalizado =
            anio.length === 2
                ? `20${anio}`
                : anio;

        return `${dia}/${mes}/${anioNormalizado}`;
    }

    return texto;
}
function obtenerFechaMananaHistorial(): string {
    const fecha = new Date();

    fecha.setDate(fecha.getDate() + 1);

    return formatearFechaHistorialDate(fecha);
}

function formatearFechaHistorialApi(fechaApi: string): string {
    const texto = String(fechaApi ?? '').trim();

    const coincidencia = texto.match(
        /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (!coincidencia) {
        return texto;
    }

    const [, anio, mes, dia] = coincidencia;

    return `${dia}/${mes}/${anio}`;
}
function formatearHoraHistorialApi(fechaApi: string): string {
    const texto = String(fechaApi ?? '').trim();

    const coincidencia = texto.match(
        /T(\d{2}):(\d{2})/
    );

    if (!coincidencia) {
        return '';
    }

    const [, hora, minutos] = coincidencia;

    return `${hora}:${minutos}`;
}

function obtenerFechaHoraOrdenHistorial(fechaApi: string): number {
    const texto = String(fechaApi ?? '')
        .trim()
        .replace('[UTC]', '');

    if (!texto) {
        return 0;
    }

    const fecha = new Date(texto);

    if (!Number.isFinite(fecha.getTime())) {
        return 0;
    }

    return fecha.getTime();
}

function filtrarHistorialPorMovimiento(
    historial: HistorialMovimiento[],
    tipoMovimiento: TipoFiltroMovimiento
): HistorialMovimiento[] {
    if (tipoMovimiento === 'todos') {
        return historial;
    }

    if (tipoMovimiento === 'entrada') {
        return historial.filter(
            (item) =>
                item.tipoOperacion === 'Entrada' ||
                item.tipoOperacion === 'Traslado Entrada'
        );
    }

    return historial.filter(
        (item) =>
            item.tipoOperacion === 'Salida' ||
            item.tipoOperacion === 'Traslado Salida'
    );
}
function filtrarHistorialPorFecha(
    historial: HistorialMovimiento[],
    tipoFecha: TipoFiltroFecha,
    fechaConcreta: string
): HistorialMovimiento[] {
    if (tipoFecha === 'todas') {
        return historial;
    }

    let fechaObjetivo = '';

    if (tipoFecha === 'hoy') {
        fechaObjetivo = obtenerFechaHoyHistorial();
    }

    if (tipoFecha === 'manana') {
        fechaObjetivo = obtenerFechaMananaHistorial();
    }

    if (tipoFecha === 'concreta') {
        fechaObjetivo = normalizarFechaHistorial(
            fechaConcreta
        );
    }

    if (!fechaObjetivo) {
        return historial;
    }

    return historial.filter(
        (item) =>
            normalizarFechaHistorial(item.fecha) ===
            fechaObjetivo
    );
}

function filtrarHistorialPorCorral(
    historial: HistorialMovimiento[],
    tipoCorral: TipoFiltroCorral,
    corralEspecifico: string
): HistorialMovimiento[] {
    if (tipoCorral === 'todos') {
        return historial;
    }

    const corralFiltro = String(corralEspecifico)
        .trim()
        .toLowerCase();

    if (!corralFiltro) {
        return historial;
    }

    return historial.filter(
        (item) =>
            String(item.corral)
                .trim()
                .toLowerCase() === corralFiltro
    );
}

function filtrarHistorialPorIdAnimal(
    historial: HistorialMovimiento[],
    tipoAnimal: TipoFiltroAnimal,
    idAnimalEspecifico: string
): HistorialMovimiento[] {
    if (tipoAnimal === 'todos') {
        return historial;
    }

    const idFiltro = String(idAnimalEspecifico)
        .trim()
        .toLowerCase();

    if (!idFiltro) {
        return historial;
    }

    return historial.filter(
        (item) =>
            String(item.idAnimal)
                .trim()
                .toLowerCase() === idFiltro
    );
}
function filtrarHistorialPorSeccion(
    historial: HistorialMovimiento[],
    tipoSeccion: TipoFiltroSeccionHistorial,
): HistorialMovimiento[] {
    if (tipoSeccion === 'todos') {
        return historial;
    }

    if (tipoSeccion === 'gestacion') {
        return historial.filter(
            item => item.seccion === 'Gestación',
        );
    }

    return historial.filter(
        item => item.seccion === 'Maternidad',
    );
}

function ordenarHistorial(
    historial: HistorialMovimiento[],
    orden: TipoOrdenHistorial
): HistorialMovimiento[] {
    return [...historial].sort((itemA, itemB) => {
        if (orden === 'fecha') {
            return (
                itemB.fechaRealizadoOrden -
                itemA.fechaRealizadoOrden
            );
        }

        if (orden === 'corral') {
            const corralA = Number(itemA.corral);
            const corralB = Number(itemB.corral);

            if (
                Number.isFinite(corralA) &&
                Number.isFinite(corralB)
            ) {
                return corralA - corralB;
            }

            return String(itemA.corral).localeCompare(
                String(itemB.corral)
            );
        }

        const idAnimalA = Number(itemA.idAnimal);
        const idAnimalB = Number(itemB.idAnimal);

        if (
            Number.isFinite(idAnimalA) &&
            Number.isFinite(idAnimalB)
        ) {
            return idAnimalA - idAnimalB;
        }

        return String(itemA.idAnimal).localeCompare(
            String(itemB.idAnimal)
        );
    });
}

function DatoMovimiento({
    titulo,
    valor,
    color,
    fondo,
    icono,
    cargando,
}: {
    titulo: string;
    valor: number;
    color: string;
    fondo: string;
    icono: string;
    cargando: boolean;
}) {
    return (
        <View
            style={[
                styles.movimientoPill,
                {
                    backgroundColor: fondo,
                    borderColor: color,
                },
            ]}
        >
            <View style={styles.movimientoPillLeft}>
                <Ionicons
                    name={icono}
                    size={18}
                    color={color}
                />

                <Text
                    style={[
                        styles.movimientoPillText,
                        {
                            color,
                        },
                    ]}
                >
                    {titulo}
                </Text>
            </View>

            {cargando ? (
                <ActivityIndicator
                    size="small"
                    color={color}
                />
            ) : (
                <Text
                    style={[
                        styles.movimientoPillValue,
                        {
                            color,
                        },
                    ]}
                >
                    {valor}
                </Text>
            )}
        </View>
    );
}
function CardTareaMovimiento({
    titulo,
    icono,
    color,
    fondoIcono,
    entrada,
    salida,
    cargando,
    disabled,
    onPress,
}: {
    titulo: string;
    icono: string;
    color: string;
    fondoIcono: string;
    entrada: number;
    salida: number;
    cargando: boolean;
    disabled?: boolean;
    onPress: () => void;
}) {
    const { t } = useTranslation();

    return (
        <TouchableOpacity
            activeOpacity={disabled ? 1 : 0.9}
            disabled={disabled}
            onPress={onPress}
            style={[
                styles.card,
                disabled && styles.cardDisabled,
            ]}
        >
            <View style={styles.cardBody}>
                <View style={styles.cardHeader}>
                    <View
                        style={[
                            styles.iconBox,
                            { backgroundColor: fondoIcono },
                        ]}
                    >
                        <Ionicons
                            name={icono}
                            size={26}
                            color={color}
                        />
                    </View>

                    <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                            {titulo}
                        </Text>

                        <Text style={styles.cardSubtitle}>
                            {t('tareasMovimientos.tarjetas.tareasPendientesMovimientos')}
                        </Text>
                    </View>
                </View>

                <View style={styles.movimientosPillsContainer}>
                    <DatoMovimiento
                        titulo={t('tareasMovimientos.operaciones.entrada')}
                        valor={entrada}
                        color={GREEN}
                        fondo="#ECFDF5"
                        icono="enter-outline"
                        cargando={cargando}
                    />

                    <DatoMovimiento
                        titulo={t('tareasMovimientos.operaciones.salida')}
                        valor={salida}
                        color={SALIDA}
                        fondo={SALIDA_SOFT}
                        icono="exit-outline"
                        cargando={cargando}
                    />
                </View>
            </View>
        </TouchableOpacity>
    );
}

function TareasTab() {
    const { t } = useTranslation();
    const navigation = useNavigation<any>();

    const [conteos, setConteos] =
        React.useState<ConteosPantalla>(conteosIniciales);

    const [cargando, setCargando] =
        React.useState(false);

    const [error, setError] =
        React.useState('');

    const [servidorDesactualizado, setServidorDesactualizado] =
        React.useState(false);

    const cargarConteos = React.useCallback(async () => {
        try {
            setCargando(true);
            setError('');
            setServidorDesactualizado(false);

            const respuesta =
                await consultarConteosTareasMovimientoTodos();

            setConteos({
                gestacion: {
                    entrada:
                        respuesta.gestacion?.entrada ?? 0,
                    salida:
                        respuesta.gestacion?.salida ?? 0,
                },
                maternidad: {
                    entrada:
                        respuesta.maternidad?.entrada ?? 0,
                    salida:
                        respuesta.maternidad?.salida ?? 0,
                },
            });
        } catch (errorConsulta: any) {
            console.log(
                'Error cargando tareas de movimiento:',
                errorConsulta,
            );

            setConteos(conteosIniciales);

            if (Number(errorConsulta?.status) === 404) {
                setServidorDesactualizado(true);

                setError(
                    t('tareasMovimientos.errores.actualizarServidorTareas'),
                );

                return;
            }

            setServidorDesactualizado(false);

            setError(
                errorConsulta?.message ??
                t('tareasMovimientos.errores.noCargarTareas'),
            );
        } finally {
            setCargando(false);
        }
    }, [t]);

    useFocusEffect(
        React.useCallback(() => {
            cargarConteos();
        }, [cargarConteos])
    );

    return (
        <View style={styles.fondo}>
        <GradientBackground />

        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            {error ? (
                <View style={styles.errorBox}>
                    <Ionicons
                        name="warning-outline"
                        size={21}
                        color={ORANGE}
                    />

                    <View style={{ flex: 1 }}>
                        <Text style={styles.errorText}>
                            {error}
                        </Text>
                    </View>
                </View>
            ) : null}

            <CardTareaMovimiento
                titulo={t('tareasMovimientos.secciones.gestacion')}
                icono="leaf-outline"
                color={TEAL}
                fondoIcono="#E0F2F3"
                entrada={conteos.gestacion.entrada}
                salida={conteos.gestacion.salida}
                cargando={cargando}
                disabled={servidorDesactualizado}
                onPress={() =>
                    navigation.navigate('TareasMovimientosDetalle', {
                        tabInicial: 'Gestacion',
                    })
                }
            />

            <CardTareaMovimiento
                titulo={t('tareasMovimientos.secciones.maternidad')}
                icono="home-outline"
                color={TEAL}
                fondoIcono="#E0F2F3"
                entrada={conteos.maternidad.entrada}
                salida={conteos.maternidad.salida}
                cargando={cargando}
                disabled={servidorDesactualizado}
                onPress={() =>
                    navigation.navigate('TareasMovimientosDetalle', {
                        tabInicial: 'Maternidad',
                    })
                }
            />
        </ScrollView>
        </View>
    );
}
// function FiltroFechaHistorial({
//     tipoFiltro,
//     fechaConcreta,
//     onCambiarTipo,
//     onCambiarFecha,
// }: {
//     tipoFiltro: TipoFiltroFechaHistorial;
//     fechaConcreta: string;
//     onCambiarTipo: (tipo: TipoFiltroFechaHistorial) => void;
//     onCambiarFecha: (fecha: string) => void;
// }) {
//     return (
//         <View style={styles.filtroHistorialCard}>
//             <View style={styles.filtroHistorialHeader}>
//                 <View style={styles.filtroHistorialIconBox}>
//                     <Ionicons
//                         name="calendar-outline"
//                         size={18}
//                         color={PURPLE}
//                     />
//                 </View>

//                 <Text style={styles.filtroHistorialTitle}>
//                     Filtrar por fecha
//                 </Text>
//             </View>

//             <View style={styles.filtroHistorialChips}>
//                 <TouchableOpacity
//                     activeOpacity={0.85}
//                     onPress={() => onCambiarTipo('todas')}
//                     style={[
//                         styles.filtroChip,
//                         tipoFiltro === 'todas' &&
//                         styles.filtroChipSelected,
//                     ]}
//                 >
//                     <Text
//                         style={[
//                             styles.filtroChipText,
//                             tipoFiltro === 'todas' &&
//                             styles.filtroChipTextSelected,
//                         ]}
//                     >
//                         Todas
//                     </Text>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                     activeOpacity={0.85}
//                     onPress={() => onCambiarTipo('hoy')}
//                     style={[
//                         styles.filtroChip,
//                         tipoFiltro === 'hoy' &&
//                         styles.filtroChipSelected,
//                     ]}
//                 >
//                     <Text
//                         style={[
//                             styles.filtroChipText,
//                             tipoFiltro === 'hoy' &&
//                             styles.filtroChipTextSelected,
//                         ]}
//                     >
//                         Hoy
//                     </Text>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                     activeOpacity={0.85}
//                     onPress={() => onCambiarTipo('ayer')}
//                     style={[
//                         styles.filtroChip,
//                         tipoFiltro === 'ayer' &&
//                         styles.filtroChipSelected,
//                     ]}
//                 >
//                     <Text
//                         style={[
//                             styles.filtroChipText,
//                             tipoFiltro === 'ayer' &&
//                             styles.filtroChipTextSelected,
//                         ]}
//                     >
//                         Ayer
//                     </Text>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                     activeOpacity={0.85}
//                     onPress={() => onCambiarTipo('concreta')}
//                     style={[
//                         styles.filtroChip,
//                         tipoFiltro === 'concreta' &&
//                         styles.filtroChipSelected,
//                     ]}
//                 >
//                     <Text
//                         style={[
//                             styles.filtroChipText,
//                             tipoFiltro === 'concreta' &&
//                             styles.filtroChipTextSelected,
//                         ]}
//                     >
//                         Fecha
//                     </Text>
//                 </TouchableOpacity>
//             </View>

//             {tipoFiltro === 'concreta' && (
//                 <View style={styles.filtroFechaInputBox}>
//                     <Ionicons
//                         name="calendar-number-outline"
//                         size={18}
//                         color={MUTED}
//                     />

//                     <TextInput
//                         value={fechaConcreta}
//                         onChangeText={(texto) =>
//                             onCambiarFecha(
//                                 texto
//                                     .replace(/[^0-9/-]/g, '')
//                                     .slice(0, 10)
//                             )
//                         }
//                         placeholder="DD/MM/AAAA"
//                         placeholderTextColor="#94A3B8"
//                         keyboardType="number-pad"
//                         style={styles.filtroFechaInput}
//                     />
//                 </View>
//             )}
//         </View>
//     );
// }

function CardHistorialMovimiento({
    item,
}: {
    item: HistorialMovimiento;
}) {
    const { t } = useTranslation();

    const esEntrada =
        item.tipoOperacion === 'Entrada' ||
        item.tipoOperacion === 'Traslado Entrada';

    const textoOperacion =
        item.tipoOperacion === 'Entrada'
            ? t('tareasMovimientos.operaciones.entrada')
            : item.tipoOperacion === 'Salida'
                ? t('tareasMovimientos.operaciones.salida')
                : item.tipoOperacion === 'Traslado Entrada'
                    ? t('tareasMovimientosDetalle.operaciones.trasladoEntrada')
                    : t('tareasMovimientosDetalle.operaciones.trasladoSalida');

    const textoSeccion =
        item.seccion === 'Gestación'
            ? t('tareasMovimientos.secciones.gestacion')
            : t('tareasMovimientos.secciones.maternidad');

    const textoCorral = esEntrada
        ? t('tareasMovimientos.tarjetas.corralDestino')
        : t('tareasMovimientos.tarjetas.corralOrigen');

    const corralCorto =
        String(item.corral).trim().length <= 2;

    const colorOperacion = esEntrada
        ? GREEN
        : SALIDA;

    const fondoSuave = esEntrada
        ? '#ECFDF5'
        : SALIDA_SOFT;

    const bordeSuave = esEntrada
        ? '#A7F3D0'
        : SALIDA_BORDER;

    const iconoOperacion: string =
        esEntrada
            ? 'enter-outline'
            : 'exit-outline';

    return (
        <View style={styles.historialCard}>
            <View
                style={[
                    styles.cardTopLine,
                    {
                        backgroundColor:
                            colorOperacion,
                    },
                ]}
            />

            <View style={styles.historialBody}>
                <View style={styles.historialHeader}>
                    <View style={styles.historialHeaderLeft}>
                        <View
                            style={[
                                styles.historialIconBox,
                                {
                                    backgroundColor:
                                        fondoSuave,
                                    borderColor:
                                        bordeSuave,
                                },
                            ]}
                        >
                            <Ionicons
                                name={iconoOperacion}
                                size={20}
                                color={colorOperacion}
                            />
                        </View>

                        <View style={{ flex: 1 }}>
                            <Text
                                style={[
                                    styles.historialOperacion,
                                    {
                                        color:
                                            colorOperacion,
                                    },
                                ]}
                            >
                                {textoOperacion}
                            </Text>

                            <Text style={styles.historialSeccion}>
                                {t('tareasMovimientos.operaciones.realizada')}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.realizadaBadge}>
                        <Ionicons
                            name={
                                item.seccion === 'Gestación'
                                    ? 'leaf-outline'
                                    : 'home-outline'
                            }
                            size={17}
                            color={GREEN}
                        />

                        <Text style={styles.realizadaText}>
                            {textoSeccion}
                        </Text>
                    </View>
                </View>

                <View style={styles.historialInfoRow}>
                    <View
                        style={[
                            styles.historialAnimalBox,
                            {
                                backgroundColor: '#EFF6FF',
                                borderColor: '#93C5FD',
                                borderWidth: 2,
                            },
                        ]}
                    >
                        <Text style={styles.historialLabel}>
                            {t('tareasMovimientos.tarjetas.idAnimal')}
                        </Text>

                        <Text style={styles.historialAnimalId}>
                            {item.idAnimal}
                        </Text>

                        <Text style={styles.historialCrotal}>
                            {item.crotal || t('tareasMovimientos.tarjetas.sinCrotal')}
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.historialCorralBox,
                            {
                                backgroundColor: '#FFFFFF',
                                borderColor: '#CBD5E1',
                                borderWidth: 2,
                            },
                        ]}
                    >
                        <Text style={styles.historialCorralLabel}>
                            {textoCorral}
                        </Text>

                        <Text
                            style={[
                                styles.historialCorralValue,
                                corralCorto &&
                                styles.historialCorralValueCorto,
                            ]}
                        >
                            {item.corral}
                        </Text>
                    </View>
                </View>

                <View style={styles.historialFechasRow}>
                    <View
                        style={[
                            styles.historialFechaMiniBox,
                            styles.historialFechaProgramadaBox,
                        ]}
                    >
                        <View style={styles.historialFechaMiniHeader}>
                            <Ionicons
                                name="calendar-outline"
                                size={16}
                                color={PURPLE}
                            />

                            <Text
                                style={styles.historialFechaMiniLabel}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.75}
                            >
                                {t('tareasMovimientos.tarjetas.fecha')}
                            </Text>
                        </View>

                        <Text
                            style={styles.historialFechaMiniValue}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {item.fecha}
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.historialFechaMiniBox,
                            styles.historialFechaRealizadaMiniBox,
                        ]}
                    >
                        <View style={styles.historialFechaMiniHeader}>
                            <Ionicons
                                name="time-outline"
                                size={16}
                                color={GREEN}
                            />

                            <Text
                                style={styles.historialFechaRealizadoMiniLabel}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.75}
                            >
                                {t('tareasMovimientos.tarjetas.fechaRealizado')}
                            </Text>
                        </View>

                        <Text
                            style={styles.historialFechaRealizadoMiniValue}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {item.fechaRealizado}

                            {item.horaRealizado ? (
                                <Text style={styles.historialHoraRealizadoInline}>
                                    {` ${item.horaRealizado}`}
                                </Text>
                            ) : null}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

function BarraAccionesHistorial({
    onAbrirFiltros,
    hayFiltrosActivos,
    ordenHistorial,
    desplegableOrdenVisible,
    onToggleOrden,
    onCambiarOrden,
}: {
    onAbrirFiltros: () => void;
    hayFiltrosActivos: boolean;
    ordenHistorial: TipoOrdenHistorial;
    desplegableOrdenVisible: boolean;
    onToggleOrden: () => void;
    onCambiarOrden: (
        orden: TipoOrdenHistorial,
    ) => void;
}) {
    const { t } = useTranslation();

    const textoOrden =
        ordenHistorial === 'fecha'
            ? t('tareasMovimientos.orden.porFecha')
            : ordenHistorial === 'corral'
                ? t('tareasMovimientos.orden.porCorral')
                : t('tareasMovimientos.orden.porId');

    const iconoOrden: string =
        ordenHistorial === 'fecha'
            ? 'calendar-outline'
            : ordenHistorial === 'corral'
                ? 'home-outline'
                : 'paw-outline';

    return (
        <View style={styles.historialActionsBar}>
            <TouchableOpacity
                activeOpacity={0.85}
                onPress={onAbrirFiltros}
                style={[
                    styles.historialFilterButton,
                    hayFiltrosActivos &&
                    styles.historialFilterButtonActive,
                ]}
            >
                <Ionicons
                    name="filter-outline"
                    size={17}
                    color={TEAL}
                />

                <Text style={styles.historialFilterText}>
                    {t('tareasMovimientos.filtros.titulo')}
                </Text>

                {hayFiltrosActivos && (
                    <View style={styles.historialFilterDot} />
                )}
            </TouchableOpacity>

            <View style={styles.historialSeccionWrapper}>
                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={onToggleOrden}
                    style={[
                        styles.historialSeccionButton,
                        ordenHistorial !== 'fecha' &&
                        styles.historialSeccionButtonActive,
                    ]}
                >
                    <Ionicons
                        name={iconoOrden}
                        size={17}
                        color={TEAL}
                    />

                    <Text style={styles.historialFilterText}>
                        {textoOrden}
                    </Text>

                    <Ionicons
                        name={
                            desplegableOrdenVisible
                                ? 'chevron-up-outline'
                                : 'chevron-down-outline'
                        }
                        size={15}
                        color={TEAL}
                    />
                </TouchableOpacity>

                {desplegableOrdenVisible && (
                    <View style={styles.historialSeccionDropdown}>
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() =>
                                onCambiarOrden('fecha')
                            }
                            style={[
                                styles.historialSeccionOption,
                                ordenHistorial === 'fecha' &&
                                styles.historialSeccionOptionSelected,
                            ]}
                        >
                            <Ionicons
                                name="calendar-outline"
                                size={17}
                                color={TEAL}
                            />

                            <Text style={styles.historialSeccionOptionText}>
                                {t('tareasMovimientos.orden.porFecha')}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() =>
                                onCambiarOrden('corral')
                            }
                            style={[
                                styles.historialSeccionOption,
                                ordenHistorial === 'corral' &&
                                styles.historialSeccionOptionSelected,
                            ]}
                        >
                            <Ionicons
                                name="home-outline"
                                size={17}
                                color={TEAL}
                            />

                            <Text style={styles.historialSeccionOptionText}>
                                {t('tareasMovimientos.orden.porCorral')}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() =>
                                onCambiarOrden('idAnimal')
                            }
                            style={[
                                styles.historialSeccionOption,
                                ordenHistorial === 'idAnimal' &&
                                styles.historialSeccionOptionSelected,
                            ]}
                        >
                            <Ionicons
                                name="paw-outline"
                                size={17}
                                color={TEAL}
                            />

                            <Text style={styles.historialSeccionOptionText}>
                                {t('tareasMovimientos.orden.porId')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );
}
function HistorialTab() {
    const { t } = useTranslation();
    const navigation = useNavigation<any>();

    const [historial, setHistorial] =
        React.useState<HistorialMovimiento[]>([]);

    const [cargandoHistorial, setCargandoHistorial] =
        React.useState(false);

    const [errorHistorial, setErrorHistorial] =
        React.useState('');

    const [ordenHistorial, setOrdenHistorial] =
        React.useState<TipoOrdenHistorial>('fecha');

    const [
        desplegableOrdenVisible,
        setDesplegableOrdenVisible,
    ] = React.useState(false);

    const filtrosHistorial =
        useFiltrosHistorialMovimientosStore(
            state => state.filtrosHistorial,
        );

    const cargarHistorial =
        React.useCallback(async () => {
            try {
                setCargandoHistorial(true);
                setErrorHistorial('');

                const [
                    historialGestacion,
                    historialMaternidad,
                    corralesGestacion,
                    corralesMaternidad,
                ] = await Promise.all([
                    consultarHistorialMovimientoGestacion(),
                    consultarHistorialMovimientoMaternidad(),
                    consultarCorralesGestacion(),
                    consultarCorralesMaternidad(),
                ]);

                const mapaCorralesGestacion =
                    crearMapaCorralesPorId(
                        corralesGestacion,
                    );

                const mapaCorralesMaternidad =
                    crearMapaCorralesPorId(
                        corralesMaternidad,
                    );

                const historialGestacionAdaptado:
                    HistorialMovimiento[] =
                    historialGestacion.map(item => {
                        const corralId =
                            Number(item.corralId);

                        const corralVisible =
                            Number.isFinite(corralId) &&
                                mapaCorralesGestacion[
                                corralId
                                ] !== undefined
                                ? String(
                                    mapaCorralesGestacion[
                                    corralId
                                    ],
                                )
                                : String(
                                    item.corralId ??
                                    '—',
                                );

                        const fechaRealizadoOriginal = String(
                            (item as any).raw?.fechaRealizado ??
                            (item as any).raw?.fecha_realizado ??
                            (item as any).fechaRealizado ??
                            ''
                        );

                        return {
                            id: `gestacion-${item.id}`,
                            tipoOperacion:
                                item.tipoOperacion,
                            seccion: 'Gestación',
                            idAnimal:
                                item.idAnimal,
                            crotal:
                                item.crotal,
                            corral:
                                corralVisible,
                            fecha:
                                formatearFechaHistorialApi(item.fecha),
                            fechaRealizado:
                                formatearFechaHistorialApi(
                                    fechaRealizadoOriginal
                                ),
                            horaRealizado:
                                formatearHoraHistorialApi(
                                    fechaRealizadoOriginal
                                ),
                            fechaRealizadoOrden:
                                obtenerFechaHoraOrdenHistorial(
                                    fechaRealizadoOriginal
                                ),
                        };
                    });

                const historialMaternidadAdaptado:
                    HistorialMovimiento[] =
                    historialMaternidad.map(item => {
                        const corralId =
                            Number(item.corralId);

                        const corralVisible =
                            Number.isFinite(corralId) &&
                                mapaCorralesMaternidad[
                                corralId
                                ] !== undefined
                                ? String(
                                    mapaCorralesMaternidad[
                                    corralId
                                    ],
                                )
                                : String(
                                    item.corralId ??
                                    '—',
                                );

                        const fechaRealizadoOriginal = String(
                            (item as any).raw?.fechaRealizado ??
                            (item as any).raw?.fecha_realizado ??
                            (item as any).fechaRealizado ??
                            ''
                        );

                        return {
                            id: `maternidad-${item.id}`,
                            tipoOperacion:
                                item.tipoOperacion,
                            seccion: 'Maternidad',
                            idAnimal:
                                item.idAnimal,
                            crotal:
                                item.crotal,
                            corral:
                                corralVisible,
                            fecha:
                                formatearFechaHistorialApi(item.fecha),
                            fechaRealizado:
                                formatearFechaHistorialApi(
                                    fechaRealizadoOriginal
                                ),
                            horaRealizado:
                                formatearHoraHistorialApi(
                                    fechaRealizadoOriginal
                                ),
                            fechaRealizadoOrden:
                                obtenerFechaHoraOrdenHistorial(
                                    fechaRealizadoOriginal
                                ),
                        };
                    });

                const historialCompleto = [
                    ...historialGestacionAdaptado,
                    ...historialMaternidadAdaptado,
                ].sort((itemA, itemB) => {
                    return (
                        itemB.fechaRealizadoOrden -
                        itemA.fechaRealizadoOrden
                    );
                });

                setHistorial(
                    historialCompleto,
                );
            } catch (errorConsulta: any) {
                console.log(
                    'Error cargando historial de movimientos:',
                    errorConsulta,
                );

                setHistorial([]);

                setErrorHistorial(
                    errorConsulta?.message ??
                    t('tareasMovimientos.errores.noCargarHistorial'),
                );
            } finally {
                setCargandoHistorial(false);
            }
        }, [t]);

    useFocusEffect(
        React.useCallback(() => {
            cargarHistorial();
        }, [cargarHistorial]),
    );

    const historialFiltradoMovimiento =
        filtrarHistorialPorMovimiento(
            historial,
            filtrosHistorial.tipoMovimiento,
        );

    const historialFiltradoFecha =
        filtrarHistorialPorFecha(
            historialFiltradoMovimiento,
            filtrosHistorial.tipoFecha,
            filtrosHistorial.fechaConcreta,
        );

    const historialFiltradoCorral =
        filtrarHistorialPorCorral(
            historialFiltradoFecha,
            filtrosHistorial.tipoCorral,
            filtrosHistorial.corralEspecifico,
        );

    const historialFiltradoAnimal =
        filtrarHistorialPorIdAnimal(
            historialFiltradoCorral,
            filtrosHistorial.tipoAnimal,
            filtrosHistorial.idAnimalEspecifico,
        );

    const historialFiltrado =
        filtrarHistorialPorSeccion(
            historialFiltradoAnimal,
            filtrosHistorial.tipoSeccion ?? 'todos',
        );

    const historialOrdenado =
        ordenarHistorial(
            historialFiltrado,
            ordenHistorial,
        );

    const hayFiltrosPantallaActivos =
        filtrosHistorial.tipoMovimiento !==
        'todos' ||
        filtrosHistorial.tipoFecha !==
        'todas' ||
        filtrosHistorial.tipoCorral !==
        'todos' ||
        filtrosHistorial.tipoAnimal !==
        'todos';



    const hayFiltrosActivos =
        hayFiltrosPantallaActivos ||
        (filtrosHistorial.tipoSeccion ?? 'todos') !== 'todos';
    const cambiarOrdenHistorial = (
        orden: TipoOrdenHistorial,
    ) => {
        setOrdenHistorial(orden);
        setDesplegableOrdenVisible(false);
    };

    const abrirFiltrosHistorial = () => {
        setDesplegableOrdenVisible(false);

        navigation.navigate(
            'FiltrosHistorialMovimientos',
        );
    };
    return (
        <View style={styles.fondo}>
            <GradientBackground />

            <BarraAccionesHistorial
                hayFiltrosActivos={hayFiltrosActivos}
                ordenHistorial={ordenHistorial}
                desplegableOrdenVisible={desplegableOrdenVisible}
                onToggleOrden={() =>
                    setDesplegableOrdenVisible(
                        visible => !visible,
                    )
                }
                onCambiarOrden={cambiarOrdenHistorial}
                onAbrirFiltros={abrirFiltrosHistorial}
            />

            {desplegableOrdenVisible && (
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={() =>
                        setDesplegableOrdenVisible(false)
                    }
                    style={styles.historialDropdownBackdrop}
                />
            )}

            <ScrollView
                style={styles.screen}
                contentContainerStyle={
                    styles.content
                }
                showsVerticalScrollIndicator={
                    false
                }
            >
                {cargandoHistorial &&
                    historial.length === 0 ? (
                    <View
                        style={
                            styles.historialEmptyCard
                        }
                    >
                        <ActivityIndicator
                            size="small"
                            color={TEAL}
                        />

                        <Text
                            style={
                                styles.historialEmptyTitle
                            }
                        >
                            {t('tareasMovimientos.carga.cargandoHistorial')}
                        </Text>
                    </View>
                ) : null}

                {!cargandoHistorial &&
                    errorHistorial ? (
                    <View
                        style={
                            styles.historialEmptyCard
                        }
                    >
                        <Ionicons
                            name="warning-outline"
                            size={34}
                            color={ORANGE}
                        />

                        <Text
                            style={
                                styles.historialEmptyTitle
                            }
                        >
                            {t('tareasMovimientos.errores.noCargarHistorialTitulo')}                        </Text>

                        <Text
                            style={
                                styles.historialEmptyText
                            }
                        >
                            {errorHistorial}
                        </Text>
                    </View>
                ) : null}

                {!cargandoHistorial &&
                    !errorHistorial &&
                    historialOrdenado.length === 0 ? (
                    <View
                        style={
                            styles.historialEmptyCard
                        }
                    >
                        <Ionicons
                            name="search-outline"
                            size={34}
                            color={MUTED}
                        />

                        <Text
                            style={
                                styles.historialEmptyTitle
                            }
                        >
                            {t('tareasMovimientos.vacio.sinResultados')}
                        </Text>

                        <Text
                            style={
                                styles.historialEmptyText
                            }
                        >
                            {hayFiltrosActivos
                                ? t('tareasMovimientos.vacio.sinMovimientosConFiltros')
                                : t('tareasMovimientos.vacio.sinMovimientosTodavia')}
                        </Text>
                    </View>
                ) : null}

                {!errorHistorial &&
                    historialOrdenado.map(
                        item => (
                            <CardHistorialMovimiento
                                key={item.id}
                                item={item}
                            />
                        ),
                    )}
            </ScrollView>
        </View>
    );
}

export const TareasMovimientosScreen = () => {
    const { t } = useTranslation();

    return (
        <TopTab.Navigator
            initialRouteName="Tareas"
            screenOptions={{
                tabBarActiveTintColor: TEAL,
                tabBarInactiveTintColor: '#94A3B8',
                tabBarIndicatorStyle: {
                    backgroundColor: TEAL,
                    height: 3,
                    borderRadius: 999,
                },
                tabBarStyle: {
                    backgroundColor: '#FFFFFF',
                    height: 48,
                    elevation: 2,
                    shadowColor: '#000',
                    shadowOpacity: 0.04,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 2 },
                },
                tabBarLabelStyle: {
                    fontSize: 14,
                    fontWeight: '900',
                    textTransform: 'none',
                },
                tabBarPressColor: TEAL_SOFT,
            }}
        >
            <TopTab.Screen
                name="Tareas"
                component={TareasTab}
                options={{
                    title: t('tareasMovimientos.tabs.tareas'),
                }}
            />

            <TopTab.Screen
                name="Historial"
                component={HistorialTab}
                options={{
                    title: t('tareasMovimientos.tabs.historial'),
                }}
            />
        </TopTab.Navigator>
    );
};

const styles = StyleSheet.create({
    historialCard: {
        backgroundColor: CARD,
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: BORDER,

        shadowColor: '#0F172A',
        shadowOpacity: 0.05,
        shadowRadius: 7,
        shadowOffset: {
            width: 0,
            height: 3,
        },

        elevation: 2,
    },

    historialBody: {
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 12,
    },

    historialHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },

    historialHeaderLeft: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: 6,
    },

    historialIconBox: {
        width: 34,
        height: 34,
        borderRadius: 12,
        borderWidth: 2,

        alignItems: 'center',
        justifyContent: 'center',

        marginRight: 8,
    },

    historialOperacion: {
        fontSize: 18,
        fontWeight: '900',
    },

    historialSeccion: {
        color: MUTED,
        fontSize: 11,
        fontWeight: '800',
        marginTop: 0,
    },

    realizadaBadge: {
        minHeight: 34,
        borderRadius: 999,
        backgroundColor: '#ECFDF5',
        borderWidth: 2,
        borderColor: '#5EEAD4',
        paddingHorizontal: 11,

        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },

    realizadaText: {
        color: GREEN,
        fontSize: 14,
        fontWeight: '900',
    },

    historialInfoRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 8,
        marginBottom: 9,
    },

    historialAnimalBox: {
        flex: 1.25,
        borderRadius: 15,
        borderWidth: 1.3,
        paddingHorizontal: 11,
        paddingVertical: 9,
        justifyContent: 'center',
    },

    historialLabel: {
        color: MUTED,
        fontSize: 11,
        fontWeight: '800',
        marginBottom: 1,
    },

    historialAnimalId: {
        color: TEXT,
        fontSize: 25,
        lineHeight: 29,
        fontWeight: '900',
        marginBottom: 2,
    },

    historialCrotal: {
        color: MUTED,
        fontSize: 11,
        fontWeight: '700',
    },

    historialCorralBox: {
        minWidth: 104,
        borderRadius: 15,
        borderWidth: 1.3,
        paddingHorizontal: 10,
        paddingVertical: 9,
        alignItems: 'flex-end',
        justifyContent: 'flex-start',
    },

    historialCorralLabel: {
        color: MUTED,
        fontSize: 11,
        fontWeight: '800',
        marginBottom: 5,
        textAlign: 'right',
    },

    historialCorralValue: {
        color: TEXT,
        fontSize: 25,
        lineHeight: 29,
        fontWeight: '900',
        textAlign: 'right',
    },

    historialCorralValueCorto: {
        width: '100%',
        textAlign: 'center',
    },

    historialFechaBox: {
        minHeight: 44,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#DDD6FE',
        backgroundColor: '#F5F3FF',
        paddingHorizontal: 10,

        flexDirection: 'row',
        alignItems: 'center',
    },

    historialFechaLeft: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    historialFechaLabel: {
        color: '#5B21B6',
        fontSize: 13,
        fontWeight: '900',
    },

    historialFechaValue: {
        color: PURPLE,
        fontSize: 15,
        fontWeight: '900',
    },
    historialActionsBar: {
        backgroundColor: CARD,
        borderBottomWidth: 1,
        borderBottomColor: TEAL_BORDER,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: 'row',
        gap: 8,
        zIndex: 1000,
        elevation: 1000,
        overflow: 'visible',
    },

    historialFilterButton: {
        flex: 1,
        height: 42,
        borderRadius: 14,
        backgroundColor: TEAL_SOFT,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    historialSeccionWrapper: {
        flex: 1,
        position: 'relative',
        zIndex: 1001,
        elevation: 1001,
        overflow: 'visible',
    },

    historialSeccionButton: {
        height: 42,
        borderRadius: 14,
        backgroundColor: TEAL_SOFT,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },

    historialSeccionButtonActive: {
        backgroundColor: TEAL_SOFT2,
        borderColor: TEAL_BORDER_ACTIVE,
    },

    historialSeccionDropdown: {
        position: 'absolute',
        top: 48,
        right: 0,
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        padding: 6,
        shadowColor: '#0F172A',
        shadowOpacity: 0.14,
        shadowRadius: 14,
        shadowOffset: {
            width: 0,
            height: 8,
        },
        elevation: 2000,
        zIndex: 2000,
    },

    historialSeccionOption: {
        minHeight: 44,
        borderRadius: 12,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },

    historialSeccionOptionSelected: {
        backgroundColor: TEAL_SOFT,
    },

    historialSeccionOptionText: {
        flex: 1,
        color: TEAL_DARK,
        fontSize: 13,
        fontWeight: '900',
    },

    historialDropdownBackdrop: {
        position: 'absolute',
        top: 64,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'transparent',
        zIndex: 900,
        elevation: 900,
    },

    cardDisabled: {
        opacity: 0.48,
    },

    resumenMovimientos: {
        flexDirection: 'row',
        gap: 12,
    },

    datoResumenCard: {
        flex: 1,
        minHeight: 116,
        borderRadius: 18,
        borderWidth: 1.5,
        paddingHorizontal: 14,
        paddingVertical: 14,

        alignItems: 'center',
        justifyContent: 'center',
    },

    datoResumenIconBox: {
        width: 42,
        height: 42,
        borderRadius: 14,

        alignItems: 'center',
        justifyContent: 'center',

        marginBottom: 8,
    },

    datoResumenTitulo: {
        color: MUTED,
        fontSize: 13,
        fontWeight: '900',
        marginBottom: 4,
    },

    datoResumenValor: {
        fontSize: 32,
        lineHeight: 36,
        fontWeight: '900',
    },
    datoTitulo: {
        color: MUTED,
        fontSize: 14,
        fontWeight: '900',
    },

    datoDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },

    datoValor: {
        fontSize: 24,
        fontWeight: '900',
    },
    // Contenedor con el degradado detrás
    fondo: {
        flex: 1,
        backgroundColor: TEAL,
    },

    // Transparente para que se vea el degradado
    screen: {
        flex: 1,
        backgroundColor: 'transparent',
    },

    content: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 28,
    },

    errorBox: {
        backgroundColor: '#FFF7ED',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#FED7AA',
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 14,

        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },

    errorText: {
        color: '#9A3412',
        fontSize: 13,
        fontWeight: '800',
    },

    errorRetryText: {
        color: '#C2410C',
        fontSize: 12,
        fontWeight: '900',
        marginTop: 2,
    },

    card: {
        backgroundColor: CARD,
        borderRadius: 22,
        overflow: 'hidden',
        marginBottom: 14,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        shadowColor: '#0A5F67',
        shadowOpacity: 0.12,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },

    cardTopLine: {
        height: 6,
    },

    cardBody: {
        padding: 16,
        paddingTop: 18,
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14,
    },

    iconBox: {
        width: 52,
        height: 52,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        alignItems: 'center',
        justifyContent: 'center',
    },

    cardTitle: {
        color: TEAL_DARK,
        fontSize: 22,
        fontWeight: '900',
    },

    cardSubtitle: {
        color: MUTED,
        fontSize: 13,
        fontWeight: '700',
        marginTop: 2,
    },

    emptyScreen: {
        flex: 1,
        backgroundColor: BG,
        padding: 16,
        justifyContent: 'center',
    },

    emptyCard: {
        backgroundColor: CARD,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: BORDER,
        padding: 24,
        alignItems: 'center',
    },

    emptyTitle: {
        color: TEXT,
        fontSize: 22,
        fontWeight: '900',
        marginTop: 10,
    },

    emptyText: {
        color: MUTED,
        fontSize: 14,
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 4,
    },
    filtroHistorialCard: {
        backgroundColor: CARD,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: BORDER,
        padding: 14,
        marginBottom: 14,

        shadowColor: '#0F172A',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: {
            width: 0,
            height: 3,
        },

        elevation: 2,
    },

    filtroHistorialHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },

    filtroHistorialIconBox: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: '#F3E8FF',

        alignItems: 'center',
        justifyContent: 'center',

        marginRight: 10,
    },

    filtroHistorialTitle: {
        color: TEXT,
        fontSize: 16,
        fontWeight: '900',
    },

    filtroHistorialChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },

    filtroChip: {
        minHeight: 38,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: BORDER,
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 14,

        alignItems: 'center',
        justifyContent: 'center',
    },

    filtroChipSelected: {
        backgroundColor: '#F5F3FF',
        borderColor: '#C4B5FD',
    },

    filtroChipText: {
        color: MUTED,
        fontSize: 13,
        fontWeight: '900',
    },

    filtroChipTextSelected: {
        color: PURPLE,
    },

    filtroFechaInputBox: {
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#C4B5FD',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        marginTop: 12,

        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },

    filtroFechaInput: {
        flex: 1,
        height: '100%',
        color: TEXT,
        fontSize: 15,
        fontWeight: '800',
        paddingVertical: 0,
    },

    historialEmptyCard: {
        backgroundColor: CARD,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: BORDER,
        padding: 24,
        alignItems: 'center',
        marginTop: 8,
    },

    historialEmptyTitle: {
        color: TEXT,
        fontSize: 19,
        fontWeight: '900',
        marginTop: 10,
    },

    historialEmptyText: {
        color: MUTED,
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 4,
    },

    historialFilterButtonActive: {
        backgroundColor: TEAL_SOFT2,
        borderColor: TEAL_BORDER_ACTIVE,
    },

    historialFilterText: {
        color: TEAL_DARK,
        fontSize: 13,
        fontWeight: '900',
    },

    historialFilterDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: ORANGE,
        marginLeft: 2,
    },
    movimientosPillsContainer: {
        flexDirection: 'row',
        gap: 10,
    },

    movimientoPill: {
        flex: 1,
        minHeight: 48,
        borderRadius: 999,
        borderWidth: 1.3,
        paddingHorizontal: 13,

        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },

    movimientoPillLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    movimientoPillText: {
        fontSize: 13,
        fontWeight: '900',
    },

    movimientoPillValue: {
        fontSize: 22,
        fontWeight: '900',
    },
    historialFechasRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 8,
    },

    historialFechaMiniBox: {
        flex: 1,
        minHeight: 64,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 9,
        paddingVertical: 9,
        justifyContent: 'center',
    },

    historialFechaProgramadaBox: {
        borderColor: '#C4B5FD',
        backgroundColor: '#F5F3FF',
        borderWidth: 2,
    },
    historialFechaRealizadaMiniBox: {
        borderColor: '#5EEAD4',
        backgroundColor: '#ECFDF5',
        borderWidth: 2,
    },

    historialFechaMiniHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        marginBottom: 6,
    },

    historialFechaMiniLabel: {
        flex: 1,
        color: '#5B21B6',
        fontSize: 14,
        fontWeight: '900',
    },

    historialFechaRealizadoMiniLabel: {
        flex: 1,
        color: GREEN,
        fontSize: 14,
        fontWeight: '900',
    },

    historialFechaMiniValue: {
        color: PURPLE,
        fontSize: 15,
        fontWeight: '900',
    },

    historialFechaRealizadoMiniValue: {
        color: GREEN,
        fontSize: 15,
        fontWeight: '900',
    },
    historialHoraRealizadoInline: {
        color: GREEN,
        fontSize: 16,
        fontWeight: '900',
    },
});