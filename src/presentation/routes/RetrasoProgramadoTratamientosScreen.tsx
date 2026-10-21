/* eslint-disable prettier/prettier */
import React, { useCallback, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';

import {
    consultarRetrasosProgramadosMaternidad,
    RetrasoProgramadoMaternidad,
    consultarCorralesMaternidad,
    crearMapaCorralesPorId,
} from '../../stores/apiApp';
import { useTranslation } from 'react-i18next';

const TEXT = '#0F172A';
const MUTED = '#64748B';
const BG = '#F6F8FC';
const BRAND = '#4C1D95';

type RetrasoProgramadoConNombreCorral = RetrasoProgramadoMaternidad & {
    nombreCorral: number;
};

type GrupoRetrasoProgramado = {
    id: string;
    agrupacion: number;
    corralInicio: number;
    corralFin: number;
    delay: number;
    cantidadCorrales: number;
};

function agruparRetrasosPorMinutos(
    retrasos: RetrasoProgramadoConNombreCorral[],
): GrupoRetrasoProgramado[] {
    const retrasosOrdenados = [...retrasos].sort(
        (a, b) => Number(a.nombreCorral) - Number(b.nombreCorral),
    );

    const grupos: GrupoRetrasoProgramado[] = [];

    retrasosOrdenados.forEach(item => {
        const corral = Number(item.nombreCorral);
        const delay = Number(item.delay);

        if (!Number.isFinite(corral) || !Number.isFinite(delay)) {
            return;
        }

        const ultimoGrupo = grupos[grupos.length - 1];

        const esMismoGrupo =
            ultimoGrupo &&
            ultimoGrupo.delay === delay &&
            ultimoGrupo.corralFin + 1 === corral;

        if (esMismoGrupo) {
            ultimoGrupo.corralFin = corral;
            ultimoGrupo.cantidadCorrales += 1;
            ultimoGrupo.id = `${ultimoGrupo.corralInicio}-${ultimoGrupo.corralFin}-${delay}`;
            return;
        }

        grupos.push({
            id: `${corral}-${corral}-${delay}`,
            agrupacion: grupos.length + 1,
            corralInicio: corral,
            corralFin: corral,
            delay,
            cantidadCorrales: 1,
        });
    });

    return grupos;
}

export const RetrasoProgramadoTratamientosScreen = ({ navigation }: any) => {
    const [retrasos, setRetrasos] = useState<RetrasoProgramadoConNombreCorral[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const { t } = useTranslation();
    const gruposRetraso = useMemo(() => {
        return agruparRetrasosPorMinutos(retrasos);
    }, [retrasos]);

    const cargarRetrasos = useCallback(async () => {
        try {
            setCargando(true);
            setError('');

            const [datosRetrasos, corralesMaternidad] = await Promise.all([
                consultarRetrasosProgramadosMaternidad(),
                consultarCorralesMaternidad(),
            ]);

            const mapaCorralesPorId = crearMapaCorralesPorId(corralesMaternidad);

            const retrasosConNombreCorral = datosRetrasos.map(item => {
                const idCorral = Number(item.idCorral);

                const nombreCorral = Number(
                    mapaCorralesPorId[idCorral] ?? idCorral,
                );

                return {
                    ...item,
                    idCorral,
                    delay: Number(item.delay),
                    nombreCorral,
                };
            });

            setRetrasos(retrasosConNombreCorral);
        } catch (errorConsulta: any) {
            console.log('Error al cargar retrasos programados:', errorConsulta);

            setError(
                errorConsulta?.message ??
                t('retrasoProgramado.errorCargaMensaje')
            );

            setRetrasos([]);
        } finally {
            setCargando(false);
        }
    }, [t]);

    useFocusEffect(
        useCallback(() => {
            cargarRetrasos();
        }, [cargarRetrasos]),
    );

    const obtenerTextoMinutos = (delay: number) => {
        return Math.abs(delay) === 1
            ? t('retrasoProgramado.minuto')
            : t('retrasoProgramado.minutos');
    };
    if (cargando) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={BRAND} />

                <Text style={styles.loadingText}>
                    {t('retrasoProgramado.cargando')}
                </Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.errorIcon}>
                    <Ionicons
                        name="alert-circle-outline"
                        size={38}
                        color="#DC2626"
                    />
                </View>

                <Text style={styles.errorTitle}>
                    {t('retrasoProgramado.errorTitulo')}
                </Text>

                <Text style={styles.errorText}>
                    {error}
                </Text>
            </View>
        );
    }

    if (gruposRetraso.length === 0) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.emptyIcon}>
                    <Ionicons
                        name="time-outline"
                        size={38}
                        color={BRAND}
                    />
                </View>

                <Text style={styles.emptyTitle}>
                    {t('retrasoProgramado.emptyTitulo')}
                </Text>

                <Text style={styles.emptyText}>
                    {t('retrasoProgramado.emptyDescripcion')}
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
                <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                        <Ionicons
                            name="information-circle-outline"
                            size={26}
                            color={BRAND}
                        />
                    </View>

                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoTitle}>
                            {t('retrasoProgramado.titulo')}
                        </Text>
                    </View>
                </View>

                <View style={styles.tableCard}>
                    <View style={styles.tableHeader}>
                        <View style={styles.colAgrupacion}>
                            <Text style={styles.tableHeaderText}>
                                {t('retrasoProgramado.agrupacion')}
                            </Text>
                        </View>

                        <View style={styles.colCorrales}>
                            <Text style={styles.tableHeaderText}>
                                {t('retrasoProgramado.corrales')}
                            </Text>
                        </View>

                        <View style={styles.colRetraso}>
                            <Text style={styles.tableHeaderText}>
                                {t('retrasoProgramado.retrasoIntervalo')}
                            </Text>
                        </View>
                    </View>

                    {gruposRetraso.map((grupo, index) => (
                        <View
                            key={grupo.id}
                            style={[
                                styles.tableRow,
                                index === gruposRetraso.length - 1
                                    ? styles.tableRowLast
                                    : undefined,
                            ]}
                        >
                            <View style={styles.colAgrupacion}>
                                <View style={styles.groupBadge}>
                                    <Text style={styles.groupBadgeText}>
                                        {grupo.agrupacion}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.colCorrales}>
                                <Text style={styles.tableCellText}>
                                    {grupo.corralInicio === grupo.corralFin
                                        ? `${grupo.corralInicio}`
                                        : `${grupo.corralInicio} al ${grupo.corralFin}`}
                                </Text>
                            </View>

                            <View style={styles.colRetraso}>
                                <View style={styles.delayPillTable}>
                                    <Text style={styles.delayPillText}>
                                        {grupo.delay} {obtenerTextoMinutos(grupo.delay)}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    ))}
                </View>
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
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 90,
        gap: 14,
    },

    centerContainer: {
        flex: 1,
        backgroundColor: BG,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 28,
    },

    loadingText: {
        marginTop: 14,
        fontSize: 16,
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
    },

    infoCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
        marginBottom: 4,
    },

    infoIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#EDE9FE',
        alignItems: 'center',
        justifyContent: 'center',
    },

    infoTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: TEXT,
        marginBottom: 3,
    },

    infoText: {
        fontSize: 13,
        fontWeight: '700',
        color: MUTED,
        lineHeight: 18,
    },

    tableCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
    },

    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        paddingHorizontal: 8,
        paddingVertical: 11,
    },

    tableHeaderText: {
        fontSize: 12,
        fontWeight: '900',
        color: TEXT,
    },

    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },

    tableRowLast: {
        borderBottomWidth: 0,
    },

    colAgrupacion: {
        flex: 0.9,
        justifyContent: 'center',
    },

    colCorrales: {
        flex: 1.25,
        justifyContent: 'center',
    },

    colRetraso: {
        flex: 1.45,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },

    groupBadge: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
    },

    groupBadgeText: {
        fontSize: 14,
        fontWeight: '900',
        color: TEXT,
    },

    tableCellText: {
        fontSize: 15,
        fontWeight: '800',
        color: TEXT,
    },

    delayPillTable: {
        backgroundColor: '#F5F3FF',
        borderRadius: 10,
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#DDD6FE',
    },

    delayPillText: {
        fontSize: 13,
        fontWeight: '900',
        color: '#7C3AED',
    },

    errorIcon: {
        width: 78,
        height: 78,
        borderRadius: 39,
        backgroundColor: '#FEE2E2',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18,
    },

    errorTitle: {
        fontSize: 23,
        fontWeight: '900',
        color: TEXT,
        textAlign: 'center',
        marginBottom: 8,
    },

    errorText: {
        fontSize: 16,
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 20,
    },

    retryButton: {
        height: 50,
        paddingHorizontal: 22,
        borderRadius: 16,
        backgroundColor: BRAND,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },

    retryButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '900',
    },

    emptyIcon: {
        width: 78,
        height: 78,
        borderRadius: 39,
        backgroundColor: '#EDE9FE',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18,
    },

    emptyTitle: {
        fontSize: 23,
        fontWeight: '900',
        color: TEXT,
        textAlign: 'center',
        marginBottom: 8,
    },

    emptyText: {
        fontSize: 16,
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
        lineHeight: 22,
    },
});