/* eslint-disable prettier/prettier */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    View,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    TouchableOpacity,
    Modal,
    Keyboard,
} from "react-native";
import {
    Appbar,
    Button,
    Card,
    Switch,
    Text,
    TextInput,
} from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import { awrStore } from "../../stores/awrStore";
import { useAwrConn } from "../../stores/awrConnStore";
import { useTranslation } from "react-i18next";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useAjustesEnvioMaternidadStore } from "../../stores/ajustesEnvioMaternidadStore";
import {
    obtenerLecturaEspada,
    obtenerAnimalPorId,
    obtenerCorralMaternidad,
} from "../routes/obtenerLecturaEspada";
import { useAuthStore } from "../../stores/authStore";
import { useLectorCrotales } from "../../stores/useLectorCrotales";

type Modo = "entrada" | "salida" | "lectura" | "busqueda";

const BRAND = "#0F766E";
// Fondo liso: el verde agua suave con el que termina el degradado de las demás pantallas
const BG = "#8CC7CC";
const CARD = "#FFFFFF";
const BORDER = "#E5E7EB";
const TEXT = "#0F172A";
const MUTED = "#64748B";
const ERROR = "#B91C1C";

const CONFIG_BG = "#F1F5F9";
const CONFIG_BORDER = "#CBD5E1";
const CONFIG_DIVIDER = "#CBD5E1";

const CORRAL_BG = "#FFFFFF";
const CORRAL_BORDER = "#E2E8F0";
const CORRAL_ICON_BG = "#F8FAFC";
const CORRAL_ICON_BORDER = "#CBD5E1";
const CORRAL_ICON_COLOR = "#475569";
const SWITCH_SCALE = Platform.OS === "ios" ? 0.75 : 0.70;

const SHADOW_CARD = {
    shadowColor: "#0F172A",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
};

const SHADOW_SOFT = {
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
};

const SHADOW_ACTIVE = {
    shadowColor: BRAND,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
};

const CARD_STYLE = {
    borderRadius: 18,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    ...SHADOW_CARD,
};

const CONFIG_CARD_STYLE = {
    borderRadius: 18,
    backgroundColor: CONFIG_BG,
    borderWidth: 1.5,
    borderColor: CONFIG_BORDER,
    ...SHADOW_CARD,
};

const CORRAL_CARD_STYLE = {
    borderRadius: 18,
    backgroundColor: CORRAL_BG,
    borderWidth: 1.5,
    borderColor: CORRAL_BORDER,
    ...SHADOW_CARD,
};

const SECTION_DIVIDER = {
    height: 1,
    backgroundColor: CONFIG_DIVIDER,
    marginVertical: 14,
};

function ModoCard({
    titulo,
    descripcion,
    active,
    onPress,
}: {
    titulo: string;
    descripcion: string;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={{
                flex: 1,
                minHeight: 64,
                borderRadius: 14,
                borderWidth: active ? 1.5 : 1,
                borderColor: active ? BRAND : BORDER,
                backgroundColor: active ? "#F0FDFA" : "#FFFFFF",
                paddingVertical: 9,
                paddingHorizontal: 10,
                justifyContent: "space-between",
                ...(active ? SHADOW_ACTIVE : SHADOW_SOFT),
            }}
        >
            <View
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                }}
            >
                <Text
                    style={{
                        color: TEXT,
                        fontWeight: "900",
                        fontSize: 15,
                    }}
                    numberOfLines={1}
                >
                    {titulo}
                </Text>

                <View
                    style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: active ? BRAND : "#CBD5E1",
                    }}
                />
            </View>

            <Text
                style={{
                    color: active ? BRAND : MUTED,
                    fontSize: 11,
                    lineHeight: 14,
                    fontWeight: active ? "700" : "500",
                    marginTop: 3,
                }}
                numberOfLines={2}
            >
                {descripcion}
            </Text>
        </TouchableOpacity>
    );
}

function OpcionCompacta({
    label,
    active,
    onPress,
}: {
    label: string;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={{
                flex: 1,
                height: 40,
                borderRadius: 12,
                borderWidth: active ? 1.5 : 1,
                borderColor: active ? BRAND : BORDER,
                backgroundColor: active ? "#F0FDFA" : "#FFFFFF",
                alignItems: "center",
                justifyContent: "center",
                ...(active ? SHADOW_ACTIVE : SHADOW_SOFT),
            }}
        >
            <Text
                style={{
                    color: active ? BRAND : TEXT,
                    fontWeight: "900",
                    fontSize: 13,
                }}
                numberOfLines={1}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}

function SwitchLine({
    title,
    description,
    value,
    onValueChange,
}: {
    title: string;
    description: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
}) {
    return (
        <View
            style={{
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "#E2E8F0",
                backgroundColor: "#FFFFFF",
                paddingVertical: 9,
                paddingHorizontal: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                ...SHADOW_SOFT,
            }}
        >
            <View style={{ flex: 1, paddingRight: 8 }}>
                <Text
                    style={{
                        color: TEXT,
                        fontWeight: "900",
                        fontSize: 14,
                    }}
                >
                    {title}
                </Text>

                <Text
                    style={{
                        color: MUTED,
                        marginTop: 2,
                        fontSize: 11,
                        lineHeight: 15,
                    }}
                >
                    {description}
                </Text>
            </View>

            <View
                style={{
                    width: 48,
                    height: 30,
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "visible",
                }}
            >
                <Switch
                    value={value}
                    onValueChange={onValueChange}
                    color={BRAND}
                    style={{
                        transform: [
                            { scaleX: SWITCH_SCALE },
                            { scaleY: SWITCH_SCALE },
                        ],
                    }}
                />
            </View>
        </View>
    );
}

const limpiarMensajeBackend = (mensaje?: string) => {
    if (!mensaje) return "";
    return mensaje.replace(/^Error:\s*/i, "").trim();
};

const normalizarTextoBackend = (valor: any) => {
    return String(valor ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "")
        .trim();
};

const obtenerMensajeErrorBackend = (respuesta: any) => {
    if (typeof respuesta?.data === "string") {
        return respuesta.data;
    }

    return (
        respuesta?.data?.message ||
        respuesta?.data?.mensaje ||
        respuesta?.data?.error ||
        respuesta?.rawText ||
        `HTTP ${respuesta?.status}`
    );
};

const respuestaEsCorralLibre = (respuesta: any) => {
    const texto = normalizarTextoBackend(obtenerMensajeErrorBackend(respuesta));

    return (
        respuesta?.status === 404 ||
        texto.includes("corralvacio") ||
        texto.includes("corralempty") ||
        texto.includes("emptycorral") ||
        texto.includes("penempty") ||
        texto.includes("emptypen") ||
        texto.includes("corralnoencontrado") ||
        texto.includes("pennoencontrado") ||
        texto.includes("noencontrado") ||
        texto.includes("notfound")
    );
};

const obtenerDetalleCorralOcupado = (respuesta: any, corral: string) => {
    const animal = respuesta?.data ?? {};

    const id =
        animal?.animalId ??
        animal?.idAnimal ??
        animal?.identificador ??
        animal?.id ??
        "—";

    return `El corral ${corral} ya está ocupado.\n\nID: ${id}`;
};

export const ConfiguracionLecturaMaternidadScreen = () => {
    const { t } = useTranslation();
    const navigation = useNavigation<any>();
    const rol = useAuthStore((s) => s.rol ?? []);
    const esAdmin = rol.includes("admin");

 const {
    lectorConectado,
    crotalLeido,
    iniciarLectura,
    detenerLectura,
    limpiarCrotalLeido,
    tipoLectorActivo,
    nombreLector,
} = useLectorCrotales();
    const conectarEspada = useAwrConn((s) => s.connect);
    const currentAwrId = useAwrConn((s) => s.currentId);
    const awrConnecting = useAwrConn((s) => s.connecting);

    const espadasGuardadas = awrStore((s) => s.devices);
    const hayEspadasGuardadas = espadasGuardadas.length > 0;

    const [modalEspadasVisible, setModalEspadasVisible] = useState(false);
    const [espadaConectandoId, setEspadaConectandoId] = useState<string | null>(null);
    const [validandoCorral, setValidandoCorral] = useState(false);

    const [modo, setModo] = useState<Modo>("entrada");
    const [corral, setCorral] = useState("");
    const detectarDesconocidos = useAjustesEnvioMaternidadStore(
        (s) => s.detectarDesconocidos
    );

    const confirmar = useAjustesEnvioMaternidadStore(
        (s) => s.confirmar
    );
    const [tipoBusqueda, setTipoBusqueda] = useState<"crotal" | "id">("crotal");
    const [origenBusquedaCrotal, setOrigenBusquedaCrotal] = useState<"manual" | "espada">("manual");
    const [valorBusqueda, setValorBusqueda] = useState("");

    const [buscandoAnimal, setBuscandoAnimal] = useState(false);
    const [leyendoBusquedaEspada, setLeyendoBusquedaEspada] = useState(false);
    const [esperandoCoincidencia, setEsperandoCoincidencia] = useState(false);

    const [avisoVisible, setAvisoVisible] = useState(false);
    const [avisoTitulo, setAvisoTitulo] = useState("");
    const [avisoMensaje, setAvisoMensaje] = useState("");
    const [avisoTipo, setAvisoTipo] = useState<"warning" | "error" | "info">("info");

    const [animalPendiente, setAnimalPendiente] = useState<any | null>(null);
    const [crotalEsperado, setCrotalEsperado] = useState("");

    const [lecturaNoCoincidente, setLecturaNoCoincidente] = useState<{
        crotal: string;
        id: string;
    } | null>(null);

    const ultimoCrotalProcesadoRef = useRef<string>("");
    const scrollRef = useRef<ScrollView | null>(null);
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const requiereCorral = modo === "entrada";
    const requiereBusqueda = modo === "busqueda";

    const irAConfiguracionAwr = () => {
        if (hayEspadasGuardadas) {
            setModalEspadasVisible(true);
            return;
        }

        const topTabsNavigation = navigation.getParent?.();
        const stackNavigation = topTabsNavigation?.getParent?.();

        if (stackNavigation?.navigate) {
            stackNavigation.navigate("GeneralAwrStartScan");
            return;
        }

        navigation.navigate("GeneralAwrStartScan");
    };

    const conectarEspadaGuardada = async (id: string) => {
        try {
            setEspadaConectandoId(id);

            await conectarEspada(id);
            await iniciarLectura?.();

            setModalEspadasVisible(false);

            mostrarAviso(
                "Conectado",
                "La espada se ha conectado correctamente.",
                "info"
            );
        } catch {
            mostrarAviso(
                "Error",
                "No se pudo conectar con la espada seleccionada.",
                "error"
            );
        } finally {
            setEspadaConectandoId(null);
        }
    };



    const moverScrollAlFinal = React.useCallback(() => {
        if (Platform.OS === "android") {
            setTimeout(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
            }, 250);
        }
    }, []);

    const mostrarAviso = (
        titulo: string,
        mensaje: string,
        tipo: "warning" | "error" | "info" = "info"
    ) => {
        setAvisoTitulo(titulo);
        setAvisoMensaje(mensaje);
        setAvisoTipo(tipo);
        setAvisoVisible(true);
    };

    const cerrarAviso = () => {
        setAvisoVisible(false);
        setAvisoTitulo("");
        setAvisoMensaje("");
    };

    const resetEstadoBusqueda = async () => {
        setBuscandoAnimal(false);
        setLeyendoBusquedaEspada(false);
        setEsperandoCoincidencia(false);
        setAnimalPendiente(null);
        setCrotalEsperado("");
        setLecturaNoCoincidente(null);
        ultimoCrotalProcesadoRef.current = "";
        limpiarCrotalLeido();

        try {
            await detenerLectura?.();
        } catch { }
    };

    useEffect(() => {
        const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
            setKeyboardHeight(e.endCoordinates.height);
        });

        const hideSub = Keyboard.addListener("keyboardDidHide", () => {
            setKeyboardHeight(0);
        });

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    useEffect(() => {
        return () => {
            detenerLectura?.().catch(() => { });
        };
    }, [detenerLectura]);

    useEffect(() => {
        resetEstadoBusqueda();
    }, [modo, tipoBusqueda, origenBusquedaCrotal]);

    const puedeContinuar = useMemo(() => {
        if (requiereCorral) return corral.trim().length > 0;

        if (requiereBusqueda) {
            if (tipoBusqueda === "crotal" && origenBusquedaCrotal === "espada") {
                return lectorConectado;
            }

            return valorBusqueda.trim().length > 0;
        }

        return true;
    }, [
        requiereCorral,
        requiereBusqueda,
        corral,
        valorBusqueda,
        tipoBusqueda,
        origenBusquedaCrotal,
        lectorConectado,
    ]);

    const prepararEsperaCoincidencia = async (animal: any) => {
        const crotalAnimal =
            animal?.crotal !== null &&
                animal?.crotal !== undefined &&
                String(animal.crotal).trim() !== ""
                ? String(animal.crotal).trim()
                : "";

        if (!crotalAnimal) {
            mostrarAviso(
                t("maternidadConfig_alert_error"),
                t("maternidadConfig_alert_invalidCrotalFromBackend"),
                "error"
            );
            return false;
        }

        if (!lectorConectado) {
            mostrarAviso(
                t("maternidadConfig_alert_awrNotConnected"),
                t("maternidadConfig_alert_connectSwordBeforeContinue"),
                "warning"
            );
            return false;
        }

        try {
            setAnimalPendiente(animal);
            setCrotalEsperado(crotalAnimal);
            setEsperandoCoincidencia(true);

            setLecturaNoCoincidente(null);
            ultimoCrotalProcesadoRef.current = "";

            limpiarCrotalLeido();
            await iniciarLectura();

            return true;
        } catch {
            mostrarAviso(
                t("maternidadConfig_alert_error"),
                t("maternidadConfig_alert_couldNotStartReading"),
                "error"
            );

            setEsperandoCoincidencia(false);
            setAnimalPendiente(null);
            setCrotalEsperado("");
            return false;
        }
    };

    const onContinuar = async () => {
        if (!esAdmin) {
            Keyboard.dismiss();

            mostrarAviso(
                t("maternidadConfig_readOnlyTitle"),
                t("maternidadConfig_readOnlyUseFunction"),
                "warning"
            );
            return;
        }
        if (modo === "busqueda") {
            try {
                setBuscandoAnimal(true);

                if (tipoBusqueda === "crotal" && origenBusquedaCrotal === "espada") {
                    if (!lectorConectado) {
                        mostrarAviso(
                            t("maternidadConfig_alert_awrNotConnected"),
                            t("maternidadConfig_alert_connectSwordBeforeContinue"),
                            "warning"
                        );
                        return;
                    }

                    setLeyendoBusquedaEspada(true);
                    limpiarCrotalLeido();

                    try {
                        await iniciarLectura();
                    } catch {
                        Alert.alert(
                            t("maternidadConfig_alert_error"),
                            t("maternidadConfig_alert_couldNotStartReading")
                        );
                        setLeyendoBusquedaEspada(false);
                    }

                    return;
                }

                const valor = valorBusqueda.trim();

                if (!valor) {
                    mostrarAviso(
                        t("maternidadConfig_alert_missingData"),
                        tipoBusqueda === "crotal"
                            ? t("maternidadConfig_alert_writeCrotalToSearch")
                            : t("maternidadConfig_alert_writeIdToSearch"),
                        "warning"
                    );
                    return;
                }

                const r =
                    tipoBusqueda === "crotal"
                        ? await obtenerLecturaEspada(valor)
                        : await obtenerAnimalPorId(valor);

                if (!r.ok) {
                    if (r.status === 404) {
                        mostrarAviso(
                            t("maternidadConfig_alert_notFound"),
                            tipoBusqueda === "crotal"
                                ? t("maternidadConfig_alert_noAnimalWithCrotal")
                                : t("maternidadConfig_alert_noAnimalWithId"),
                            "warning"
                        );
                        return;
                    }

                    const detalle =
                        typeof r.data === "string"
                            ? r.data
                            : r.data?.message ||
                            r.data?.error ||
                            r.data?.mensaje ||
                            r.rawText ||
                            `HTTP ${r.status}`;

                    if (r.status === 400) {
                        mostrarAviso(
                            t("maternidadConfig_alert_warning"),
                            limpiarMensajeBackend(String(detalle)),
                            "warning"
                        );
                        return;
                    }

                    mostrarAviso(
                        t("maternidadConfig_alert_searchError"),
                        limpiarMensajeBackend(String(detalle)),
                        "error"
                    );
                    return;
                }

                const animalEncontrado = r.data ?? null;

                if (!animalEncontrado) {
                    Alert.alert(
                        t("maternidadConfig_alert_notFound"),
                        tipoBusqueda === "crotal"
                            ? t("maternidadConfig_alert_noAnimalWithCrotal")
                            : t("maternidadConfig_alert_noAnimalWithId")
                    );
                    return;
                }

                const ok = await prepararEsperaCoincidencia(animalEncontrado);
                if (!ok) return;

                return;
            } catch {
                mostrarAviso(
                    t("maternidadConfig_alert_networkError"),
                    t("maternidadConfig_alert_networkErrorMessage"),
                    "error"
                );
                return;
            } finally {
                setBuscandoAnimal(false);
            }
        }
        if (modo === "entrada") {
            const corralLimpio = corral.trim();

            if (!corralLimpio) {
                mostrarAviso(
                    "Corral obligatorio",
                    "Escribe un corral antes de continuar.",
                    "warning"
                );
                return;
            }

            try {
                setValidandoCorral(true);

                const respuestaCorral = await obtenerCorralMaternidad(corralLimpio);

                if (respuestaCorral.ok) {
                    mostrarAviso(
                        "Corral ocupado",
                        obtenerDetalleCorralOcupado(respuestaCorral, corralLimpio),
                        "warning"
                    );
                    return;
                }

                if (!respuestaEsCorralLibre(respuestaCorral)) {
                    mostrarAviso(
                        "Corral no valido ",
                        String(obtenerMensajeErrorBackend(respuestaCorral)),
                        "error"
                    );
                    return;
                }
            } catch {
                mostrarAviso(
                    "Error de validación",
                    "No se pudo comprobar si el corral está ocupado. Revisa la conexión con el servidor.",
                    "error"
                );
                return;
            } finally {
                setValidandoCorral(false);
            }
        }

        Keyboard.dismiss();

        setTimeout(() => {
            const topTabsNavigation = navigation.getParent?.();
            const stackNavigation = topTabsNavigation?.getParent?.();

            const paramsLector = {
                modo,
                corral: corral.trim(),
                detectarDesconocidos,
                confirmar,
            };

            if (stackNavigation?.navigate) {
                stackNavigation.navigate("LectorMaternidad", paramsLector);
                return;
            }

            navigation.navigate("LectorMaternidad", paramsLector);
        }, Platform.OS === "android" ? 80 : 0);
    };

    useEffect(() => {
        const crotalActual = String(crotalLeido ?? "").trim();

        if (!leyendoBusquedaEspada || !crotalActual) return;

        let cancelado = false;

        const ejecutarBusqueda = async () => {
            try {
                const r = await obtenerLecturaEspada(crotalActual);

                if (cancelado) return;

                if (!r.ok) {
                    setLeyendoBusquedaEspada(false);

                    if (r.status === 404) {
                        mostrarAviso(
                            t("maternidadConfig_alert_notFound"),
                            t("maternidadConfig_alert_noAnimalWithCrotal"),
                            "warning"
                        );
                        return;
                    }

                    const detalle =
                        typeof r.data === "string"
                            ? r.data
                            : r.data?.message ||
                            r.data?.error ||
                            r.data?.mensaje ||
                            r.rawText ||
                            `HTTP ${r.status}`;

                    if (r.status === 400) {
                        mostrarAviso(
                            t("maternidadConfig_alert_warning"),
                            limpiarMensajeBackend(String(detalle)),
                            "warning"
                        );
                        return;
                    }

                    mostrarAviso(
                        t("maternidadConfig_alert_searchError"),
                        limpiarMensajeBackend(String(detalle)),
                        "error"
                    );
                    return;
                }

                const animalEncontrado = r.data ?? null;

                if (!animalEncontrado) {
                    setLeyendoBusquedaEspada(false);
                    mostrarAviso(
                        t("maternidadConfig_alert_notFound"),
                        t("maternidadConfig_alert_noAnimalWithCrotal"),
                        "warning"
                    );
                    return;
                }

                setLeyendoBusquedaEspada(false);
                limpiarCrotalLeido();
                detenerLectura?.().catch(() => { });

                navigation.navigate("LectorMaternidad", {
                    modo: "busqueda",
                    tipoBusqueda: "crotal",
                    origenBusquedaCrotal: "espada",
                    valorBusqueda: String(animalEncontrado?.crotal ?? crotalActual),
                    animalEncontrado,
                });
            } catch {
                if (cancelado) return;

                setLeyendoBusquedaEspada(false);
                mostrarAviso(
                    t("maternidadConfig_alert_networkError"),
                    t("maternidadConfig_alert_networkErrorMessage"),
                    "error"
                );
            }
        };

        ejecutarBusqueda();

        return () => {
            cancelado = true;
        };
    }, [leyendoBusquedaEspada, crotalLeido, navigation, limpiarCrotalLeido, detenerLectura]);

    useEffect(() => {
        const leido = String(crotalLeido ?? "").trim();
        const esperado = String(crotalEsperado ?? "").trim();

        if (!esperandoCoincidencia || !animalPendiente || !leido || !esperado) return;

        if (ultimoCrotalProcesadoRef.current === leido) return;
        ultimoCrotalProcesadoRef.current = leido;

        if (leido === esperado) {
            setLecturaNoCoincidente(null);
            setEsperandoCoincidencia(false);
            limpiarCrotalLeido();
            detenerLectura?.().catch(() => { });

            navigation.navigate("LectorMaternidad", {
                modo: "busqueda",
                tipoBusqueda,
                origenBusquedaCrotal,
                valorBusqueda,
                animalEncontrado: animalPendiente,
            });
            return;
        }

        let cancelado = false;

        const cargarLecturaNoCoincidente = async () => {
            try {
                const r = await obtenerLecturaEspada(leido);

                if (cancelado) return;

                if (r.ok) {
                    const animalLeido = r.data ?? {};

                    const crotalTexto =
                        animalLeido?.crotal !== null &&
                            animalLeido?.crotal !== undefined &&
                            String(animalLeido.crotal).trim() !== ""
                            ? String(animalLeido.crotal)
                            : leido;

                    const idTexto =
                        animalLeido?.animalId !== null &&
                            animalLeido?.animalId !== undefined &&
                            String(animalLeido.animalId).trim() !== ""
                            ? String(animalLeido.animalId)
                            : "—";

                    setLecturaNoCoincidente({
                        crotal: crotalTexto,
                        id: idTexto,
                    });
                    return;
                }

                setLecturaNoCoincidente({
                    crotal: leido,
                    id: "—",
                });
            } catch {
                if (!cancelado) {
                    setLecturaNoCoincidente({
                        crotal: leido,
                        id: "—",
                    });
                }
            }
        };

        cargarLecturaNoCoincidente();

        return () => {
            cancelado = true;
        };
    }, [
        esperandoCoincidencia,
        animalPendiente,
        crotalLeido,
        crotalEsperado,
        navigation,
        limpiarCrotalLeido,
        detenerLectura,
        tipoBusqueda,
        origenBusquedaCrotal,
        valorBusqueda,
    ]);

    // Solo estético: decide el color del botón Continuar
    const botonContinuarActivo =
        puedeContinuar &&
        !buscandoAnimal &&
        !leyendoBusquedaEspada &&
        !esperandoCoincidencia &&
        !validandoCorral;

    return (
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: BG }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            <ScrollView
                ref={scrollRef}
                contentContainerStyle={{
                    flexGrow: 1,
                    padding: 12,
                    gap: 8,
                    paddingBottom: keyboardHeight > 0 ? keyboardHeight + 24 : 14,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <Card mode="contained" style={CONFIG_CARD_STYLE}>
                    <Card.Content style={{ paddingVertical: 12 }}>
                        <View
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: 12,
                            }}
                        >
                            <View style={{ flex: 1 }}>
                                <Text
                                    style={{
                                        color: "#334155",
                                        fontSize: 13,
                                        fontWeight: "900",
                                        textTransform: "uppercase",
                                        letterSpacing: 0.5,
                                    }}
                                >
                                    {t("maternidadConfig_flowSectionTitle")}
                                </Text>

                                <Text
                                    style={{
                                        color: TEXT,
                                        fontSize: 18,
                                        fontWeight: "900",
                                        marginTop: 2,
                                    }}
                                >
                                    {t("maternidadConfig_workModeTitle")}
                                </Text>

                                <Text
                                    style={{
                                        color: MUTED,
                                        marginTop: 4,
                                        lineHeight: 19,
                                    }}
                                >
                                    {t("maternidadConfig_workModeDescription")}
                                </Text>
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={() => {
                                    if (!esAdmin) {
                                        mostrarAviso(
                                            t("maternidadConfig_readOnlyTitle"),
                                            t("maternidadConfig_readOnlyModifySettings"),
                                            "warning"
                                        );
                                        return;
                                    }

                                    const topTabsNavigation = navigation.getParent?.();
                                    const stackNavigation = topTabsNavigation?.getParent?.();

                                    if (stackNavigation?.navigate) {
                                        stackNavigation.navigate("AjustesEnvioMaternidad");
                                        return;
                                    }

                                    navigation.navigate("AjustesEnvioMaternidad");
                                }}
                                style={{
                                    width: 42,
                                    height: 42,
                                    borderRadius: 14,
                                    backgroundColor: "#FFFFFF",
                                    borderWidth: 1,
                                    borderColor: "#CBD5E1",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    ...SHADOW_SOFT,
                                }}
                            >
                                <Ionicons
                                    name="settings-outline"
                                    size={21}
                                    color={BRAND}
                                />
                            </TouchableOpacity>
                        </View>

                        <View style={{ flexDirection: "row", gap: 10 }}>
                            <ModoCard
                                titulo={t("maternidadConfig_entry")}
                                descripcion={t("maternidadConfig_entryDescription")}
                                active={modo === "entrada"}
                                onPress={() => setModo("entrada")}
                            />

                            <ModoCard
                                titulo={t("maternidadConfig_exit")}
                                descripcion={t("maternidadConfig_exitDescription")}
                                active={modo === "salida"}
                                onPress={() => setModo("salida")}
                            />
                        </View>

                        <View style={{ height: 8 }} />

                        <View style={{ flexDirection: "row", gap: 10 }}>
                            <ModoCard
                                titulo={t("maternidadConfig_reading")}
                                descripcion={t("maternidadConfig_readingDescription")}
                                active={modo === "lectura"}
                                onPress={() => setModo("lectura")}
                            />

                            <ModoCard
                                titulo={t("maternidadConfig_search")}
                                descripcion={t("maternidadConfig_searchDescription")}
                                active={modo === "busqueda"}
                                onPress={() => setModo("busqueda")}
                            />
                        </View>


                    </Card.Content>
                </Card>

                {modo === "entrada" && (
                    <Card mode="contained" style={CORRAL_CARD_STYLE}>
                        <Card.Content style={{ paddingVertical: 12 }}>
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    gap: 10,
                                    marginBottom: 10,
                                }}
                            >
                                <View
                                    style={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: 19,
                                        backgroundColor: corral.trim().length === 0 ? "#FEE2E2" : CORRAL_ICON_BG,
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderWidth: 1,
                                        borderColor: corral.trim().length === 0 ? "#FECACA" : CORRAL_ICON_BORDER,
                                    }}
                                >
                                    <Ionicons
                                        name="home-outline"
                                        size={21}
                                        color={corral.trim().length === 0 ? ERROR : CORRAL_ICON_COLOR}
                                    />
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text
                                        style={{
                                            color: TEXT,
                                            fontSize: 17,
                                            fontWeight: "900",
                                        }}
                                    >
                                        {t("maternidadConfig_corralSectionTitle")}
                                    </Text>

                                    <Text
                                        style={{
                                            color: MUTED,
                                            marginTop: 2,
                                            fontSize: 12,
                                            lineHeight: 16,
                                        }}
                                    >
                                        {t("maternidadConfig_corralSectionDescription")}
                                    </Text>
                                </View>
                            </View>

                            <View
                                style={{
                                    borderRadius: 12,
                                    backgroundColor: "#FFFFFF",
                                    ...(corral.trim().length === 0 ? {} : SHADOW_SOFT),
                                }}
                            >
                                <TextInput
                                    mode="outlined"
                                    dense
                                    label={t("maternidadConfig_corralLabel")}
                                    value={corral}
                                    onChangeText={(texto) => {
                                        const soloNumeros = texto.replace(/[^0-9]/g, "");
                                        setCorral(soloNumeros.slice(0, 9));
                                    }}
                                    placeholder={t("maternidadConfig_corralPlaceholder")}
                                    keyboardType="number-pad"
                                    maxLength={9}
                                    outlineColor={corral.trim().length === 0 ? ERROR : BORDER}
                                    activeOutlineColor={corral.trim().length === 0 ? ERROR : BRAND}
                                    textColor={TEXT}
                                    style={{
                                        backgroundColor: "#FFFFFF",
                                        height: 44,
                                    }}
                                    outlineStyle={{
                                        borderRadius: 12,
                                        borderWidth: corral.trim().length === 0 ? 2 : 1.5,
                                    }}
                                    contentStyle={{
                                        fontWeight: "800",
                                        fontSize: 16,
                                    }}
                                    onFocus={moverScrollAlFinal}
                                />
                            </View>

                            {!puedeContinuar && (
                                <Text
                                    style={{
                                        color: ERROR,
                                        fontWeight: "800",
                                        marginTop: 6,
                                        fontSize: 13,
                                    }}
                                >
                                    {t("maternidadConfig_corralRequired")}
                                </Text>
                            )}
                        </Card.Content>
                    </Card>
                )}

                {modo === "busqueda" && (
                    <Card mode="contained" style={CARD_STYLE}>
                        <Card.Content style={{ paddingVertical: 12 }}>
                            <Text style={{ fontSize: 17, fontWeight: "900", color: TEXT }}>
                                {t("maternidadConfig_animalSearchTitle")}
                            </Text>

                            <Text style={{ marginTop: 4, color: MUTED, lineHeight: 19 }}>
                                {t("maternidadConfig_animalSearchDescription")}
                            </Text>

                            <View style={{ height: 10 }} />

                            <View style={{ flexDirection: "row", gap: 10 }}>
                                <OpcionCompacta
                                    label={t("maternidadConfig_searchByCrotal")}
                                    active={tipoBusqueda === "crotal"}
                                    onPress={() => {
                                        setTipoBusqueda("crotal");
                                        setValorBusqueda("");
                                    }}
                                />

                                <OpcionCompacta
                                    label={t("maternidadConfig_searchById")}
                                    active={tipoBusqueda === "id"}
                                    onPress={() => {
                                        setTipoBusqueda("id");
                                        setValorBusqueda("");
                                    }}
                                />
                            </View>

                            {tipoBusqueda === "crotal" && (
                                <>
                                    <View style={{ height: 8 }} />

                                    <View style={{ flexDirection: "row", gap: 10 }}>
                                        <OpcionCompacta
                                            label={t("maternidadConfig_manual")}
                                            active={origenBusquedaCrotal === "manual"}
                                            onPress={() => {
                                                setOrigenBusquedaCrotal("manual");
                                                setValorBusqueda("");
                                            }}
                                        />

                                        <OpcionCompacta
                                            label={t("maternidadConfig_withSword")}
                                            active={origenBusquedaCrotal === "espada"}
                                            onPress={() => {
                                                setOrigenBusquedaCrotal("espada");
                                                setValorBusqueda("");
                                            }}
                                        />
                                    </View>
                                </>
                            )}

                            {!(tipoBusqueda === "crotal" && origenBusquedaCrotal === "espada") && (
                                <>
                                    <View style={{ height: 10 }} />

                                    <View style={{ borderRadius: 12, backgroundColor: "#FFFFFF", ...SHADOW_SOFT }}>
                                        <TextInput
                                            mode="outlined"
                                            label={
                                                tipoBusqueda === "crotal"
                                                    ? t("maternidadConfig_crotalLabelSearch")
                                                    : t("maternidadConfig_idLabelSearch")
                                            }
                                            value={valorBusqueda}
                                            onChangeText={(texto) => {
                                                if (tipoBusqueda === "crotal") {
                                                    const soloNumeros = texto.replace(/[^0-9]/g, "");
                                                    setValorBusqueda(soloNumeros.slice(0, 15));
                                                } else {
                                                    setValorBusqueda(texto);
                                                }
                                            }}
                                            placeholder={
                                                tipoBusqueda === "crotal"
                                                    ? t("maternidadConfig_crotalPlaceholderSearch")
                                                    : t("maternidadConfig_idPlaceholderSearch")
                                            }
                                            keyboardType={tipoBusqueda === "crotal" ? "number-pad" : "default"}
                                            maxLength={tipoBusqueda === "crotal" ? 15 : undefined}
                                            autoCapitalize={tipoBusqueda === "id" ? "characters" : "none"}
                                            autoCorrect={false}
                                            outlineColor={BORDER}
                                            activeOutlineColor={BRAND}
                                            style={{ backgroundColor: "#FFFFFF" }}
                                            outlineStyle={{ borderRadius: 12 }}
                                        />
                                    </View>

                                    {valorBusqueda.trim().length === 0 && (
                                        <Text style={{ color: "#DC2626", fontWeight: "700", marginTop: 8 }}>
                                            {tipoBusqueda === "crotal"
                                                ? t("maternidadConfig_crotalRequiredSearch")
                                                : t("maternidadConfig_idRequiredSearch")}
                                        </Text>
                                    )}
                                </>
                            )}

                            {tipoBusqueda === "crotal" && origenBusquedaCrotal === "espada" && (
                                <Text style={{ color: MUTED, marginTop: 12 }}>
                                    {t("maternidadConfig_searchWithSwordHelp")}
                                </Text>
                            )}
                        </Card.Content>
                    </Card>
                )}

                {(buscandoAnimal || leyendoBusquedaEspada || esperandoCoincidencia) && (
                    <Card mode="contained" style={CARD_STYLE}>
                        <Card.Content style={{ paddingVertical: 12 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                                <Ionicons name="scan-outline" size={22} color={BRAND} />

                                <Text style={{ fontSize: 16, fontWeight: "900", color: TEXT }}>
                                    {leyendoBusquedaEspada
                                        ? t("maternidadConfig_readingSword")
                                        : esperandoCoincidencia
                                            ? t("maternidadConfig_waitingMatch")
                                            : t("maternidadConfig_searchingAnimal")}
                                </Text>
                            </View>

                            <Text style={{ marginTop: 8, color: MUTED }}>
                                {leyendoBusquedaEspada
                                    ? t("maternidadConfig_readingSwordDescription")
                                    : esperandoCoincidencia
                                        ? t("maternidadConfig_waitingMatchDescription", { crotal: crotalEsperado })
                                        : t("maternidadConfig_searchingAnimalDescription")}
                            </Text>

                            {esperandoCoincidencia && lecturaNoCoincidente && (
                                <View
                                    style={{
                                        marginTop: 14,
                                        borderRadius: 14,
                                        borderWidth: 1,
                                        borderColor: "#FECACA",
                                        backgroundColor: "#FEF2F2",
                                        padding: 12,
                                        ...SHADOW_SOFT,
                                    }}
                                >
                                    <Text
                                        style={{
                                            color: "#991B1B",
                                            fontWeight: "900",
                                            fontSize: 14,
                                        }}
                                    >
                                        {t("Config_lastReadMismatchTitle")}
                                    </Text>

                                    <Text
                                        style={{
                                            marginTop: 6,
                                            color: "#B91C1C",
                                            fontSize: 13,
                                            fontWeight: "700",
                                        }}
                                    >
                                        {t("Config_lastReadMismatchCrotal")}: {lecturaNoCoincidente.crotal} · {t("Config_lastReadMismatchId")}: {lecturaNoCoincidente.id}
                                    </Text>
                                </View>
                            )}
                        </Card.Content>
                    </Card>
                )}

                {!lectorConectado && (
                    <Card mode="contained" style={CARD_STYLE}>
                        <Card.Content style={{ paddingVertical: 12 }}>
                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={irAConfiguracionAwr}
                                style={{
                                    borderRadius: 16,
                                    borderWidth: 1,
                                    borderColor: "#FECACA",
                                    backgroundColor: "#FEF2F2",
                                    padding: 14,
                                    ...SHADOW_SOFT,
                                }}
                            >
                                <View
                                    style={{
                                        flexDirection: "row",
                                        alignItems: "center",
                                        gap: 12,
                                    }}
                                >
                                    <View
                                        style={{
                                            width: 36,
                                            height: 36,
                                            borderRadius: 999,
                                            alignItems: "center",
                                            justifyContent: "center",
                                            backgroundColor: "#FEE2E2",
                                        }}
                                    >
                                        <Ionicons
                                            name="alert-circle-outline"
                                            size={20}
                                            color="#DC2626"
                                        />
                                    </View>

                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={{
                                                color: "#991B1B",
                                                fontWeight: "900",
                                                fontSize: 15,
                                            }}
                                        >
                                            {t("maternidadConfig_awrDisconnectedTitle")}
                                        </Text>

                                        <Text
                                            style={{
                                                color: "#B91C1C",
                                                marginTop: 3,
                                                fontSize: 12,
                                            }}
                                        >
                                            {hayEspadasGuardadas
                                                ? t("maternidadConfig_awrSavedDescription")
                                                : t("maternidadConfig_awrNotSavedDescription")}
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name="chevron-forward-outline"
                                        size={22}
                                        color="#DC2626"
                                    />
                                </View>
                            </TouchableOpacity>
                        </Card.Content>
                    </Card>
                )}

                <View style={{ marginTop: 8, marginBottom: 6 }}>
                    <Button
                        mode="contained"
                        onPress={onContinuar}
                        disabled={
                            !puedeContinuar ||
                            buscandoAnimal ||
                            leyendoBusquedaEspada ||
                            esperandoCoincidencia ||
                            validandoCorral
                        }
                        style={
                            botonContinuarActivo
                                ? {
                                    borderRadius: 16,
                                    backgroundColor: BRAND,
                                    ...SHADOW_CARD,
                                }
                                : {
                                    // Desactivado: verde muy clarito con borde blanco, sin gris
                                    borderRadius: 16,
                                    backgroundColor: "#D3EBED",
                                    borderWidth: 1.5,
                                    borderColor: "#FFFFFF",
                                    elevation: 0,
                                    shadowOpacity: 0,
                                }
                        }
                        contentStyle={{ height: 50 }}
                        labelStyle={{
                            fontSize: 16.5,
                            fontWeight: "900",
                            color: botonContinuarActivo ? "#FFFFFF" : "#4E8F95",
                        }}
                    >
                        {validandoCorral
                            ? "Validando corral..."
                            : modo === "busqueda"
                                ? t("maternidadConfig_scan")
                                : t("maternidadConfig_continue")}
                    </Button>
                </View>
            </ScrollView>

            <Modal
                visible={modalEspadasVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalEspadasVisible(false)}
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: "rgba(15, 23, 42, 0.45)",
                        justifyContent: "center",
                        alignItems: "center",
                        paddingHorizontal: 20,
                    }}
                >
                    <View
                        style={{
                            width: "100%",
                            maxWidth: 420,
                            backgroundColor: "#FFFFFF",
                            borderRadius: 24,
                            paddingHorizontal: 18,
                            paddingVertical: 18,
                            ...SHADOW_CARD,
                        }}
                    >
                        <View
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 12,
                                marginBottom: 14,
                            }}
                        >
                            <View
                                style={{
                                    width: 54,
                                    height: 54,
                                    borderRadius: 27,
                                    backgroundColor: "#ECFDF5",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <Ionicons
                                    name="bluetooth-outline"
                                    size={28}
                                    color={BRAND}
                                />
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text
                                    style={{
                                        fontSize: 24,
                                        fontWeight: "900",
                                        color: TEXT,
                                    }}
                                >
                                    Espadas guardadas
                                </Text>

                                <Text
                                    style={{
                                        fontSize: 16,
                                        color: MUTED,
                                        marginTop: 2,
                                        fontWeight: "600",
                                    }}
                                >
                                    Selecciona una espada para conectarla.
                                </Text>
                            </View>
                        </View>

                        <ScrollView
                            style={{ maxHeight: 320 }}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ gap: 10 }}
                        >
                            {espadasGuardadas.map((item) => {
                                const titulo = item.name || item.label || item.id;

                                const esActual =
                                    currentAwrId &&
                                    currentAwrId.toLowerCase() === item.id.toLowerCase();

                                const conectada = esActual && lectorConectado;
                                const conectando = espadaConectandoId === item.id || awrConnecting;

                                return (
                                    <TouchableOpacity
                                        key={item.id}
                                        activeOpacity={0.9}
                                        onPress={() => conectarEspadaGuardada(item.id)}
                                        disabled={conectando}
                                        style={{
                                            borderRadius: 18,
                                            borderWidth: conectada ? 1.5 : 1,
                                            borderColor: conectada ? "#86EFAC" : "#E2E8F0",
                                            backgroundColor: conectada ? "#F0FDF4" : "#F8FAFC",
                                            padding: 14,
                                            ...SHADOW_SOFT,
                                        }}
                                    >
                                        <View
                                            style={{
                                                flexDirection: "row",
                                                alignItems: "center",
                                                gap: 12,
                                            }}
                                        >
                                            <View
                                                style={{
                                                    width: 52,
                                                    height: 52,
                                                    borderRadius: 26,
                                                    backgroundColor: conectada ? "#DCFCE7" : "#E5E7EB",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                }}
                                            >
                                                <Ionicons
                                                    name={conectada ? "bluetooth" : "bluetooth-outline"}
                                                    size={26}
                                                    color={conectada ? "#16A34A" : "#475569"}
                                                />
                                            </View>

                                            <View style={{ flex: 1 }}>
                                                <Text
                                                    style={{
                                                        fontSize: 20,
                                                        fontWeight: "900",
                                                        color: TEXT,
                                                    }}
                                                    numberOfLines={1}
                                                >
                                                    {titulo}
                                                </Text>

                                                <Text
                                                    style={{
                                                        fontSize: 14,
                                                        color: MUTED,
                                                        marginTop: 2,
                                                    }}
                                                    numberOfLines={1}
                                                >
                                                    {item.id}
                                                </Text>

                                                <Text
                                                    style={{
                                                        fontSize: 14,
                                                        fontWeight: "800",
                                                        color: conectada ? "#166534" : "#64748B",
                                                        marginTop: 5,
                                                    }}
                                                >
                                                    {conectando
                                                        ? "Conectando..."
                                                        : conectada
                                                            ? "Conectado"
                                                            : "Toca para conectar"}
                                                </Text>
                                            </View>

                                            <Ionicons
                                                name={conectada ? "checkmark-circle" : "chevron-forward-outline"}
                                                size={28}
                                                color={conectada ? "#16A34A" : "#94A3B8"}
                                            />
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <View
                            style={{
                                marginTop: 18,
                            }}
                        >
                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => setModalEspadasVisible(false)}
                                style={{
                                    height: 50,
                                    borderRadius: 14,
                                    backgroundColor: BRAND,
                                    alignItems: "center",
                                    justifyContent: "center",
                                    ...SHADOW_ACTIVE,
                                }}
                            >
                                <Text
                                    style={{
                                        color: "#FFFFFF",
                                        fontWeight: "900",
                                        fontSize: 17,
                                    }}
                                >
                                    Salir
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={avisoVisible}
                transparent
                animationType="fade"
                onRequestClose={cerrarAviso}
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: "rgba(15, 23, 42, 0.45)",
                        justifyContent: "center",
                        alignItems: "center",
                        paddingHorizontal: 24,
                    }}
                >
                    <View
                        style={{
                            width: "100%",
                            maxWidth: 390,
                            backgroundColor: "#FFFFFF",
                            borderRadius: 24,
                            paddingHorizontal: 20,
                            paddingVertical: 18,
                            ...SHADOW_CARD,
                        }}
                    >
                        <View
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 10,
                                marginBottom: 14,
                                alignSelf: "flex-start",
                                marginLeft: 4,
                            }}
                        >
                            <View
                                style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 22,
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backgroundColor:
                                        avisoTipo === "error"
                                            ? "#FEF2F2"
                                            : avisoTipo === "warning"
                                                ? "#FFF7ED"
                                                : "#EEF2FF",
                                }}
                            >
                                <Ionicons
                                    name={
                                        avisoTipo === "error"
                                            ? "alert-circle-outline"
                                            : avisoTipo === "warning"
                                                ? "warning-outline"
                                                : "information-circle-outline"
                                    }
                                    size={22}
                                    color={
                                        avisoTipo === "error"
                                            ? "#DC2626"
                                            : avisoTipo === "warning"
                                                ? "#EA580C"
                                                : BRAND
                                    }
                                />
                            </View>

                            <Text
                                style={{
                                    fontSize: 22,
                                    fontWeight: "900",
                                    color: TEXT,
                                }}
                            >
                                {avisoTitulo}
                            </Text>
                        </View>

                        <Text
                            style={{
                                fontSize: 17,
                                lineHeight: 25,
                                color: MUTED,
                                textAlign: "center",
                                marginBottom: 18,
                            }}
                        >
                            {avisoMensaje}
                        </Text>

                        <TouchableOpacity
                            onPress={cerrarAviso}
                            activeOpacity={0.9}
                            style={{
                                height: 42,
                                borderRadius: 14,
                                backgroundColor: BRAND,
                                alignItems: "center",
                                justifyContent: "center",
                                alignSelf: "center",
                                paddingHorizontal: 34,
                                minWidth: 130,
                                ...SHADOW_ACTIVE,
                            }}
                        >
                            <Text style={{ color: "white", fontWeight: "900", fontSize: 15 }}>
                                {t("common_accept")}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
};