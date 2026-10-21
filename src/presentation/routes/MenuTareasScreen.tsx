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

const TEXT = '#0F172A';
const MUTED = '#64748B';
const BG = '#F6F8FC';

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
            <View style={[styles.cardTopLine, { backgroundColor: color }]} />

            <View style={styles.cardBody}>
                <View style={[styles.iconCircle, { backgroundColor: fondoIcono }]}>
                    <Ionicons
                        name={icono}
                        size={30}
                        color={color}
                    />
                </View>

                <Text style={styles.cardTitle}>
                    {titulo}
                </Text>

                <Text style={styles.cardDesc}>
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
                <ActivityIndicator size="large" color="#4C1D95" />

                <Text style={styles.loadingText}>
                    Cargando tareas...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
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
        paddingTop: 28,
        paddingBottom: 90,
        gap: 18,
    },

    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },

    cardTopLine: {
        height: 6,
    },

    cardBody: {
        paddingVertical: 28,
        paddingHorizontal: 18,
        alignItems: 'center',
    },

    iconCircle: {
        width: 68,
        height: 68,
        borderRadius: 34,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18,
    },

    cardTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: TEXT,
        textAlign: 'center',
        marginBottom: 6,
    },

    cardDesc: {
        fontSize: 17,
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
        lineHeight: 23,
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
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
    },
});