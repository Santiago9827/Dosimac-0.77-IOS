import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { ConfiguracionLecturaMaternidadScreen } from './ConfiguracionLecturaMaternidadScreen';
import { ConfiguracionGestacionScreen } from './ConfiguracionLecturaGestacionScreen';

const TopTab = createMaterialTopTabNavigator();

// Paleta verde azulado (igual que Android)
const PRIMARY = '#0E7C86';
const TEAL_SOFT = '#E0F2F3';
const TEAL_BORDER = '#C4E2E5';
const TEXT = '#0B4F56';
const MUTED = '#6B7280';
const BG = '#0E7C86';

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

function CardLector({
    color,
    fondoIcono,
    icono,
    titulo,
    descripcion,
    onPress,
}: {
    color: string;
    fondoIcono: string;
    icono: string;
    titulo: string;
    descripcion: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.card}
        >
            {/* Igual que Android: sin raya de color e icono siempre en verde azulado.
                color / fondoIcono se mantienen en las props pero se usa la paleta común */}
            <View style={styles.cardBody}>
                <View style={styles.iconCircle}>
                    <Ionicons
                        name={icono}
                        size={31}
                        color={PRIMARY}
                    />
                </View>

                <Text style={styles.cardTitle}>{titulo}</Text>

                <Text style={styles.cardDescription}>
                    {descripcion}
                </Text>
            </View>
        </TouchableOpacity>
    );
}
function ConfiguracionAwrTemporal({ navigation }: any) {
    const navegarAStack = (screenName: string) => {
        const topTabsNavigation = navigation.getParent?.();
        const stackNavigation = topTabsNavigation?.getParent?.();

        if (stackNavigation?.navigate) {
            stackNavigation.navigate(screenName);
            return;
        }

        navigation.navigate(screenName);
    };

    const irAConexionBluetooth = () => {
        navegarAStack('GeneralAllflexBluetooth');
    };

    return (
        <View style={styles.screen}>
            {/* Fondo degradado como en Android */}
            <GradientBackground />

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.descriptionTop}>
                    Configura o consulta tus lectores de crotales
                </Text>

                <CardLector
                    color="#0F766E"
                    fondoIcono="#DDF3EF"
                    icono="scan-outline"
                    titulo="Conexión directa"
                    descripcion="Buscar y dar de alta un nuevo lector de crotales."
                    onPress={() => navegarAStack('GeneralAwrStartScan')}
                />

                <CardLector
                    color="#4338CA"
                    fondoIcono="#E0E7FF"
                    icono="radio-outline"
                    titulo="Lectores guardados"
                    descripcion="Ver las espadas o lectores ya configurados."
                    onPress={() => navegarAStack('GeneralAwrSaved')}
                />
{/* 
                <CardLector
                    color="#0284C7"
                    fondoIcono="#E0F2FE"
                    icono="bluetooth-outline"
                    titulo="Conectar por Bluetooth"
                    descripcion="Conectar con lector Allflex LPR por Bluetooth."
                    onPress={irAConexionBluetooth}
                /> */}
            </ScrollView>
        </View>
    );
}

export const LecturaAntenaTopTabsNavigator = () => {
    return (
        <TopTab.Navigator
            initialRouteName="LectorMaternidadTab"
            screenOptions={{
                tabBarShowIcon: false,
                tabBarActiveTintColor: PRIMARY,
                tabBarInactiveTintColor: '#94A3B8',
                tabBarIndicatorStyle: {
                    backgroundColor: PRIMARY,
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
                tabBarItemStyle: {
                    height: 48,
                    paddingVertical: 0,
                },
                tabBarLabelStyle: {
                    fontSize: 13,
                    fontWeight: '900',
                    textTransform: 'none',
                },
                tabBarPressColor: TEAL_SOFT,
            }}
        >
            <TopTab.Screen
                name="LectorMaternidadTab"
                component={ConfiguracionLecturaMaternidadScreen}
                options={{
                    title: 'Maternidad',
                }}
            />

            <TopTab.Screen
                name="LectorGestacionTab"
                component={ConfiguracionGestacionScreen}
                options={{
                    title: 'Gestación',
                }}
            />

            <TopTab.Screen
                name="ConfiguracionAwrTab"
                component={ConfiguracionAwrTemporal}
                options={{
                    title: 'Config. lector',
                }}
            />
        </TopTab.Navigator>
    );
};

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: BG,
    },

    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 22,
        paddingBottom: 110,
        gap: 18,
    },

    // Texto de arriba en blanco para que se lea sobre el verde
    descriptionTop: {
        fontSize: 16.5,
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 4,
        fontWeight: '700',
        lineHeight: 23,
    },

    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 22,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        shadowColor: '#0A5F67',
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },

    cardBody: {
        paddingVertical: 22,
        paddingHorizontal: 18,
        alignItems: 'center',
    },

    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: TEAL_SOFT,
        borderWidth: 1,
        borderColor: TEAL_BORDER,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },

    cardTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: TEXT,
        textAlign: 'center',
        marginBottom: 6,
    },

    cardDescription: {
        fontSize: 15.5,
        color: MUTED,
        textAlign: 'center',
        lineHeight: 22,
        fontWeight: '500',
    },
});