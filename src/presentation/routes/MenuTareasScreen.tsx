/* eslint-disable prettier/prettier */
import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';

import { consultarConfiguracionRetrasoProgramadoMaternidad } from '../../stores/apiApp';
import { useTranslation } from 'react-i18next';

// ─── Paleta verde azulado (igual que en Android) ─────────────────
const TEXT = '#0B4F56';
const MUTED = '#6B7280';
const BG = '#0E7C86';
const BRAND = '#0E7C86';
const BRAND_DARK = '#0A5F67';
const BRAND_SOFT = '#E0F2F3';
const BRAND_BORDER = '#C4E2E5';

// Estilo de título y subtítulo de las cards (igual que en Android):
// 'oscuro' = título verde muy oscuro en negrita + subtítulo gris medio (recomendado)
// 'verde'  = título verde azulado fino + subtítulo gris claro (versión anterior)
// 'negro'  = título casi negro en negrita fuerte + subtítulo gris claro
const ESTILO_TITULO: 'oscuro' | 'verde' | 'negro' = 'oscuro';

const ESTILOS_TITULO = {
    oscuro: {
        titulo: { color: '#0B4F56', fontWeight: '700', fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
        subtitulo: { color: '#64748B', fontSize: 14, lineHeight: 20, marginTop: 6 },
    },
    verde: {
        titulo: { color: BRAND, fontWeight: '600', letterSpacing: 0 },
        subtitulo: {},
    },
    negro: {
        titulo: { color: '#06363B', fontWeight: '900', letterSpacing: -0.3 },
        subtitulo: {},
    },
} as const;

/*
 * Fondo degradado sin librerías: franjas finas solapadas,
 * de verde azulado oscuro arriba a verde agua suave abajo.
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

function MenuTareasCard({
    titulo,
    descripcion,
    icono,
    color,
    fondoIcono,
    onPress,
}: {
    titulo: string;
    descripcion: string;
    icono: string;
    color: string;
    fondoIcono: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.card}
        >
            {/* Igual que Android: sin raya de color, icono arriba, título en medio y subtítulo abajo.
                color / fondoIcono se mantienen en las props pero se usa la paleta común */}
            <View style={styles.cardBody}>
                <View style={styles.iconCircle}>
                    <Ionicons
                        name={icono}
                        size={24}
                        color={BRAND}
                    />
                </View>

                <Text
                    style={[
                        styles.cardTitle,
                        ESTILOS_TITULO[ESTILO_TITULO].titulo,
                    ]}
                    numberOfLines={2}
                >
                    {titulo}
                </Text>

                <Text
                    style={[styles.cardDesc, ESTILOS_TITULO[ESTILO_TITULO].subtitulo]}
                    numberOfLines={2}
                >
                    {descripcion}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

export const MenuTareasScreen = ({ navigation }: any) => {
    const [cargando, setCargando] = useState(true);
    const [mostrarRetrasoProgramado, setMostrarRetrasoProgramado] = useState(false);
    const { t } = useTranslation();

    const cargarConfiguracion = useCallback(async () => {
        try {
            setCargando(true);

            const configuracion =
                await consultarConfiguracionRetrasoProgramadoMaternidad();

            setMostrarRetrasoProgramado(
                Number(configuracion?.activarDelayPorDia ?? 0) === 1,
            );
        } catch (error) {
            console.log(
                'Error al consultar configuración de retraso programado:',
                error,
            );

            setMostrarRetrasoProgramado(false);
        } finally {
            setCargando(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            cargarConfiguracion();
        }, [cargarConfiguracion]),
    );

    if (cargando) {
        return (
            <View style={styles.loadingContainer}>
                {/* Fondo degradado también mientras carga */}
                <GradientBackground />

                <ActivityIndicator size="large" color="#FFFFFF" />

                <Text style={styles.loadingText}>
                    Cargando tareas...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Fondo degradado como en Android */}
            <GradientBackground />

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <MenuTareasCard
                    titulo={t('generalHome.tareasMovimientosTitulo')}
                    descripcion={t('generalHome.tareasMovimientosDescripcion')}
                    icono="clipboard-outline"
                    color="#EA580C"
                    fondoIcono="#FFEDD5"
                    onPress={() => navigation.navigate('TareasMovimientos')}
                />

                {mostrarRetrasoProgramado && (
                    <MenuTareasCard
                        titulo={t('generalHome.retrasoProgramadoTitulo')}
                        descripcion={t('generalHome.retrasoProgramadoDescripcion')}
                        icono="time-outline"
                        color="#7C3AED"
                        fondoIcono="#EDE9FE"
                        onPress={() =>
                            navigation.navigate('RetrasoProgramadoTratamientos')
                        }
                    />
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: BG,
    },

    scroll: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 22, // separación entre el header y la primera card
        paddingBottom: 90,
        gap: 18,
    },

    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 26,
        shadowColor: BRAND_DARK,
        shadowOpacity: 0.16,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 5,
    },

    cardBody: {
        paddingTop: 16,
        paddingBottom: 16,
        paddingHorizontal: 22,
        alignItems: 'center',
    },

    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: BRAND_SOFT,
        borderWidth: 1,
        borderColor: BRAND_BORDER,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },

    // Título protagonista, centrado (color y grosor según TITULO_VERDE)
    cardTitle: {
        fontSize: 21,
        lineHeight: 26,
        textAlign: 'center',
    },

    // Subtítulo secundario: más pequeño, más claro y más fino, centrado
    cardDesc: {
        marginTop: 4,
        fontSize: 13.5,
        fontWeight: '400',
        color: '#9AA3AF',
        textAlign: 'center',
        lineHeight: 19,
    },

    loadingContainer: {
        flex: 1,
        backgroundColor: BG,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },

    loadingText: {
        marginTop: 14,
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
        textAlign: 'center',
    },
});