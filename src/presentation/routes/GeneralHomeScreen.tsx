import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Modal,
    ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useApiMovilVersionStore } from '../../stores/useApiMovilVersionStore';

import {
    obtenerBaseUrlGuardada,
    validarInstalacionActiva,
} from '../../stores/ipConfig';

import { useAuthStore } from '../../stores/authStore';

// ─── Paleta verde azulado (igual que en Android) ─────────────────
const TEXT = '#0B4F56'; // títulos en verde azulado muy oscuro
const MUTED = '#6B7280';
const BG = '#0E7C86';
const BRAND = '#0E7C86';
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

type TipoBloqueo =
    | 'ip'
    | 'login'
    | 'permiso'
    | 'conexion'
    | 'sesion'
    | 'version';
function GeneralCard({
    titulo,
    descripcion,
    icono,
    color,
    fondoIcono,
    onPress,
    disabled = false,
}: {
    titulo: string;
    descripcion: string;
    icono: string;
    color: string;
    fondoIcono: string;
    onPress: () => void;
    disabled?: boolean;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            disabled={disabled}
            style={[
                styles.card,
                disabled && styles.cardDisabled,
            ]}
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

export const GeneralHomeScreen = ({ navigation }: any) => {
    const { t } = useTranslation();

    const [validandoConexion, setValidandoConexion] = useState(false);
    const [hayIpConfigurada, setHayIpConfigurada] = useState(false);

    const [modalIpVisible, setModalIpVisible] = useState(false);
    const [tipoBloqueo, setTipoBloqueo] = useState<TipoBloqueo>('ip');

    const [mostrarConectando, setMostrarConectando] = useState(false);
    const timeoutConectandoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const token = useAuthStore((s) => s.token);
    const isHydrated = useAuthStore((s) => s.isHydrated);
    const rol = useAuthStore((s) => s.rol ?? []);

    const esAdmin = rol.includes('admin');


    const consultarVersionApiMovil = useApiMovilVersionStore(
        s => s.consultarVersionApiMovil,
    );

    const limpiarVersionActual = useApiMovilVersionStore(
        s => s.limpiarVersionActual,
    );

    const compatibleActual = useApiMovilVersionStore(
        s => s.compatibleActual,
    );

    const versionComprobada = useApiMovilVersionStore(
        s => s.versionComprobada,
    );

    const errorVersion = useApiMovilVersionStore(
        s => s.errorVersion,
    );
    const mostrarAvisoServidorDesactualizado =
        hayIpConfigurada &&
        versionComprobada &&
        !compatibleActual;

    const comprobarIpConfigurada = useCallback(async () => {
        const baseUrlGuardada = await obtenerBaseUrlGuardada();
        const existeIp = !!baseUrlGuardada;

        setHayIpConfigurada(existeIp);

        if (!existeIp) {
            limpiarVersionActual();
        }

        return existeIp;
    }, [limpiarVersionActual]);

    useFocusEffect(
        useCallback(() => {
            const comprobarEstadoPantalla = async () => {
                const existeIp = await comprobarIpConfigurada();

                if (!existeIp) {
                    return;
                }

                await consultarVersionApiMovil();
            };

            comprobarEstadoPantalla();
        }, [comprobarIpConfigurada, consultarVersionApiMovil])
    );
    useEffect(() => {
        return () => {
            if (timeoutConectandoRef.current) {
                clearTimeout(timeoutConectandoRef.current);
            }
        };
    }, []);

    const abrirModalBloqueo = (tipo: TipoBloqueo) => {
        setTipoBloqueo(tipo);
        setModalIpVisible(true);
    };

    const navegarSiHayIp = async (
        pantalla: string,
        requiereAdmin = false
    ) => {
        if (validandoConexion) return;

        const existeIp = await comprobarIpConfigurada();

        if (!existeIp) {
            abrirModalBloqueo('ip');
            return;
        }

        try {
            setValidandoConexion(true);

            timeoutConectandoRef.current = setTimeout(() => {
                setMostrarConectando(true);
            }, 700);

            const conexion = await validarInstalacionActiva();


            if (!conexion.ok) {
                abrirModalBloqueo('conexion');
                return;
            }

            const infoVersion = await consultarVersionApiMovil();

            if (!infoVersion.compatible) {
                abrirModalBloqueo('version');
                return;
            }

            if (!isHydrated) {
                abrirModalBloqueo('sesion');
                return;
            }

            if (!token) {
                abrirModalBloqueo('login');
                return;
            }

            if (requiereAdmin && !esAdmin) {
                abrirModalBloqueo('permiso');
                return;
            }

            navigation.navigate(pantalla);
        } catch (error: any) {
            abrirModalBloqueo('conexion');
        } finally {
            if (timeoutConectandoRef.current) {
                clearTimeout(timeoutConectandoRef.current);
                timeoutConectandoRef.current = null;
            }

            setMostrarConectando(false);
            setValidandoConexion(false);
        }
    };

    const tituloModal =
        tipoBloqueo === 'ip'
            ? t('generalHome.modalApplicationNotConfiguredTitle')
            : tipoBloqueo === 'login'
                ? t('generalHome.modalNoSessionTitle')
                : tipoBloqueo === 'conexion'
                    ? t('generalHome.modalInstallationUnavailableTitle')
                    : tipoBloqueo === 'sesion'
                        ? t('generalHome.modalPreparingSessionTitle')
                        : tipoBloqueo === 'version'
                            ? t('generalHome.servidorCtifeedDesactualizadoTitulo', {
                                defaultValue: 'Servidor CTIFEED desactualizado',
                            })
                            : t('generalHome.modalReadOnlyPermissionTitle');

    const textoModal =
        tipoBloqueo === 'ip'
            ? t('generalHome.modalApplicationNotConfiguredText')
            : tipoBloqueo === 'login'
                ? t('generalHome.modalNoSessionText')
                : tipoBloqueo === 'conexion'
                    ? t('generalHome.modalInstallationUnavailableText')
                    : tipoBloqueo === 'sesion'
                        ? t('generalHome.modalPreparingSessionText')
                        : tipoBloqueo === 'version'
                            ? errorVersion ||
                            t('generalHome.servidorCtifeedDesactualizadoTexto', {
                                defaultValue:
                                    'Es necesario actualizar el servidor CTIFEED para usar esta funcionalidad.',
                            })
                            : t('generalHome.modalReadOnlyPermissionText');
    const iconoModal =
        tipoBloqueo === 'permiso' || tipoBloqueo === 'version'
            ? 'warning-outline'
            : tipoBloqueo === 'login'
                ? 'person-circle-outline'
                : 'business-outline';

    return (
        <View style={styles.container}>
            {/* Fondo degradado como en Android */}
            <GradientBackground />

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.cardsWrapper}>
                    {mostrarAvisoServidorDesactualizado && (
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => abrirModalBloqueo('version')}
                            style={styles.versionWarningCard}
                        >
                            <View style={styles.versionWarningIconBox}>
                                <Ionicons
                                    name="alert-circle-outline"
                                    size={28}
                                    color="#DC2626"
                                />
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={styles.versionWarningText}>
                                    {errorVersion ||
                                        t('generalHome.servidorCtifeedDesactualizadoTexto', {
                                            defaultValue:
                                                'Es necesario actualizar el servidor CTIFEED para usar esta funcionalidad.',
                                        })}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )}
                    <GeneralCard
                        titulo={t('generalHome.tareasTitulo')}
                        descripcion={t('generalHome.tareasDescripcion')}
                        icono="clipboard-outline"
                        color="#EA580C"
                        fondoIcono="#FFEDD5"
                        disabled={validandoConexion}
                        onPress={() => navegarSiHayIp('MenuTareas', true)}
                    />
                    <GeneralCard
                        titulo={t('generalHome.movementAnimalTitle')}
                        descripcion={t('generalHome.readerDescription')}
                        icono="radio-outline"
                        color="#0F766E"
                        fondoIcono="#DDF3EF"
                        disabled={validandoConexion}
                        onPress={() => navegarSiHayIp('GeneralLecturaAntena')}
                    />

                    <GeneralCard
                        titulo={t('generalHome.movementAnimalTitle')}
                        descripcion={t('generalHome.keyboardDescription')}
                        icono="swap-horizontal-outline"
                        color="#4338CA"
                        fondoIcono="#E0E7FF"
                        disabled={validandoConexion}
                        onPress={() => navegarSiHayIp('MovimientoAnimal', true)}
                    />

                    <GeneralCard
                        titulo={t('generalHome.ctifeedTitle')}
                        descripcion={t('generalHome.ctifeedDescription')}
                        icono="enter-outline"
                        color="#2F6BFF"
                        fondoIcono="#DCE8FF"
                        disabled={validandoConexion}
                        onPress={() => navegarSiHayIp('GeneralPortal')}
                    />
                </View>
            </ScrollView>

            <Modal
                visible={modalIpVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalIpVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalIconCircle}>
                            <Ionicons
                                name={iconoModal}
                                size={34}
                                color={BRAND}
                            />
                        </View>

                        <Text style={styles.modalTitle}>
                            {tituloModal}
                        </Text>

                        <Text style={styles.modalText}>
                            {textoModal}
                        </Text>

                        <TouchableOpacity
                            activeOpacity={0.9}
                            style={styles.modalButton}
                            onPress={() => setModalIpVisible(false)}
                        >
                            <Text style={styles.modalButtonText}>
                                {t('generalHome.accept')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={mostrarConectando}
                transparent
                animationType="fade"
            >
                <View style={styles.loadingOverlay}>
                    <View style={styles.loadingCard}>
                        <ActivityIndicator size="large" color={BRAND} />

                        <Text style={styles.loadingTitle}>
                            {t('generalHome.connectingTitle')}
                        </Text>

                        <Text style={styles.loadingText}>
                            {t('generalHome.connectingText')}
                        </Text>
                    </View>
                </View>
            </Modal>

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
        justifyContent: 'center',
    },

    cardsWrapper: {
        gap: 18,
        width: '100%',
    },

    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 26,
        shadowColor: '#032A2E', // sombra más oscura para que se note sobre el verde
        shadowOpacity: 0.25,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 5,
    },

    cardDisabled: {
        opacity: 0.65,
    },

    cardTopLine: {
        height: 6,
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

    // Título protagonista: grande y en verde (color y grosor según TITULO_VERDE)
    cardTitle: {
        fontSize: 21,
        lineHeight: 26,
        textAlign: 'center',
    },

    // Subtítulo secundario: más pequeño, más claro y más fino
    cardDesc: {
        marginTop: 4,
        fontSize: 13.5,
        lineHeight: 19,
        fontWeight: '400',
        color: '#9AA3AF',
        textAlign: 'center',
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },

    modalCard: {
        width: '100%',
        maxWidth: 390,
        backgroundColor: '#FFFFFF',
        borderRadius: 28,
        paddingHorizontal: 22,
        paddingVertical: 28,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 5,
    },

    modalIconCircle: {
        width: 78,
        height: 78,
        borderRadius: 39,
        backgroundColor: BRAND_SOFT,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18,
    },

    modalTitle: {
        fontSize: 23,
        fontWeight: '800',
        color: TEXT,
        textAlign: 'center',
        marginBottom: 12,
    },

    modalText: {
        fontSize: 16,
        lineHeight: 23,
        fontWeight: '500',
        color: MUTED,
        textAlign: 'center',
        marginBottom: 24,
    },

    modalButton: {
        width: '100%',
        height: 52,
        borderRadius: 16,
        backgroundColor: BRAND,
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '900',
    },

    loadingOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },

    loadingCard: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: '#FFFFFF',
        borderRadius: 26,
        paddingHorizontal: 24,
        paddingVertical: 28,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },

    loadingTitle: {
        marginTop: 16,
        fontSize: 23,
        fontWeight: '900',
        color: TEXT,
        textAlign: 'center',
    },

    loadingText: {
        marginTop: 8,
        fontSize: 15,
        fontWeight: '700',
        color: MUTED,
        textAlign: 'center',
        lineHeight: 21,
    },
    versionWarningCard: {
        backgroundColor: '#FEF2F2',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#FECACA',
        paddingHorizontal: 15,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#991B1B',
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: {
            width: 0,
            height: 3,
        },
    },

    versionWarningIconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FEE2E2',
        alignItems: 'center',
        justifyContent: 'center',
    },

    versionWarningText: {
        color: '#7F1D1D',
        fontSize: 13,
        fontWeight: '700',
        lineHeight: 18,
    },
});