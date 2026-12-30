import React, { useEffect, useRef } from "react";
import {
  Text,
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Animated,
  Easing,
  useWindowDimensions,
} from "react-native";

import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";

import { HamburgerMenu } from "../../components/shared/HamburgerMenu";
import { farmStore } from "../../../stores/store";
import { AvisoAplicacionNoConfigurada } from "../../routes/AvisoAplicacionNoConfigurada";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

// ─── Paleta de colores ──────────────────────────────────────

const C = {
  accent: "#0E7C86",
  accentSoft: "#E0F2F3",
  accentDeep: "#0B4F56",
  accentMuted: "#6E9EA3",

  warm: "#E8930C",
  warmSoft: "#FDF1DF",

  bg: "#F3F7F8",
  bgShape: "#DDEFF0",
  surface: "#FFFFFF",
  border: "#E5E7EB",

  ink: "#111827",
  inkSoft: "#374151",
  muted: "#6B7280",
  subtle: "#9CA3AF",

  chip: "#F3F4F6",
  divider: "#F0F1F4",

  ok: "#22A06B",
  warn: "#B45309",
  warnBg: "#FEF3C7",
};

// ─── Animación de entrada ───────────────────────────────────

const useEntrance = (delay = 0) => {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(value, {
      toValue: 1,
      duration: 600,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [value, delay]);

  return {
    opacity: value,
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0, 1],
          outputRange: [16, 0],
        }),
      },
    ],
  };
};

// ─── Indicador pulsante ─────────────────────────────────────

const PulseDot = ({ color }: { color: string }) => {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
        isInteraction: false,
      })
    );

    loop.start();

    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.dotWrapper}>
      <Animated.View
        style={[
          styles.dotHalo,
          {
            backgroundColor: color,
            opacity: pulse.interpolate({
              inputRange: [0, 1],
              outputRange: [0.4, 0],
            }),
            transform: [
              {
                scale: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 2.6],
                }),
              },
            ],
          },
        ]}
      />

      <View
        style={[
          styles.dot,
          { backgroundColor: color },
        ]}
      />
    </View>
  );
};

// ─── Fondo degradado sin librerías adicionales ──────────────

const GRADIENT_STOPS: [number, string][] = [
  [0, "#0A5F67"],
  [0.32, "#0E7C86"],
  [0.58, "#86C4C9"],
  [0.82, "#E2F0F1"],
  [1, "#F3F7F8"],
];

const hexToRgb = (hex: string) => {
  const h = hex.replace("#", "");

  return [0, 2, 4].map((i) =>
    parseInt(h.slice(i, i + 2), 16)
  );
};

const colorAt = (t: number) => {
  for (let i = 0; i < GRADIENT_STOPS.length - 1; i++) {
    const [p1, c1] = GRADIENT_STOPS[i];
    const [p2, c2] = GRADIENT_STOPS[i + 1];

    if (t >= p1 && t <= p2) {
      const k = (t - p1) / (p2 - p1);

      const a = hexToRgb(c1);
      const b = hexToRgb(c2);

      const rgb = a.map((v, j) =>
        Math.round(v + (b[j] - v) * k)
      );

      return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    }
  }

  return GRADIENT_STOPS[GRADIENT_STOPS.length - 1][1];
};

const GRADIENT_STEPS = 140;
const STRIP = 100 / GRADIENT_STEPS;

const GRADIENT_STRIPS = Array.from(
  { length: GRADIENT_STEPS },
  (_, i) => ({
    color: colorAt(i / (GRADIENT_STEPS - 1)),
    top: `${i * STRIP}%`,
    height: `${STRIP * 2}%`,
  })
);

const GradientBackground = () => (
  <View
    pointerEvents="none"
    style={StyleSheet.absoluteFill}
  >
    {GRADIENT_STRIPS.map((s, i) => (
      <View
        key={i}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: s.top as `${number}%`,
          height: s.height as `${number}%`,
          backgroundColor: s.color,
        }}
      />
    ))}
  </View>
);

// ─── Pantalla principal ─────────────────────────────────────

export const HomeScreen = () => {
  const sfarm = farmStore((state) => state.farm);
  const { t } = useTranslation(["common"]);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const { width, height } = useWindowDimensions();

  // Adaptación a diferentes tamaños de iPhone
  const headerHeight = Math.max(height * 0.5, 380);
  const titleSize = Math.min(width * 0.13, 54);

  const brandAnim = useEntrance(0);
  const cardAnim = useEntrance(160);

  // Misma navegación original
  const irAInstalaciones = () => {
    navigation.navigate("FarmList");
  };

  return (
    <View style={styles.container}>
      {/* Fondo degradado */}
      <GradientBackground />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: insets.bottom + 40,
          },
        ]}
      >
        {/* ─── Cabecera ──────────────────────────── */}

        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + 40,
              minHeight: headerHeight,
            },
          ]}
        >
          {/* Círculos decorativos */}
          <View
            pointerEvents="none"
            style={styles.headerCircleA}
          />

          <View
            pointerEvents="none"
            style={styles.headerCircleB}
          />

          {/* Marca DOSIMAC */}
          <Animated.View
            style={[
              styles.brandContainer,
              brandAnim,
            ]}
          >
            <View style={styles.logoBadge}>
              <MaterialCommunityIcons
                name="warehouse"
                size={34}
                color={C.accent}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  fontSize: titleSize,
                  lineHeight: titleSize * 1.1,
                },
              ]}
              adjustsFontSizeToFit
              numberOfLines={1}
            >
              DOSIMAC
            </Text>

            <View style={styles.subtitleRow}>
              <View style={styles.subtitleLine} />

              <Text style={styles.subtitle}>
                CTIFEED
              </Text>

              <View style={styles.subtitleLine} />
            </View>
          </Animated.View>
        </View>

        {/* ─── Tarjeta de instalación ────────────── */}

        <View style={styles.content}>
          <Animated.View
            style={[
              styles.cardShadow,
              cardAnim,
            ]}
          >
            {/* La card solo informa de la instalación: no se puede pulsar */}
            <View style={styles.card}>
              {sfarm ? (
                <>
                  {/* Diseño centrado: icono arriba, nombre protagonista y ubicación */}
                  <View style={styles.cardCentered}>
                    <View style={styles.iconBadgeCentered}>
                      <MaterialCommunityIcons
                        name="barn"
                        size={30}
                        color={C.accent}
                      />
                    </View>

                    <Text style={[styles.cardLabel, styles.textCenter]}>
                      {t("common:Instalación_seleccionada")}
                    </Text>

                    <Text
                      style={[styles.farmName, styles.textCenter]}
                      numberOfLines={2}
                    >
                      {sfarm.name}
                    </Text>

                    {!!sfarm.location && (
                      <View style={[styles.locationRow, styles.rowCenter]}>
                        <MaterialCommunityIcons
                          name="map-marker-outline"
                          size={15}
                          color={C.warm}
                        />

                        <Text
                          style={styles.farmLocation}
                          numberOfLines={1}
                        >
                          {sfarm.location}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Chip de estado arriba a la derecha, con el punto que late */}
                  <View style={[styles.statusChip, styles.statusChipCorner]}>
                    <PulseDot color={C.ok} />

                    <Text style={styles.statusChipText}>
                      {t("common:Activa", {
                        defaultValue: "Activa",
                      })}
                    </Text>
                  </View>
                </>
              ) : (
                /* ─── Sin instalación seleccionada: solo el aviso ─── */

                <View style={styles.emptyState}>
                  <View
                    style={[
                      styles.iconBadge,
                      styles.warningBadge,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="alert-circle-outline"
                      size={26}
                      color={C.warn}
                    />
                  </View>

                  <Text style={[styles.warningTitle, { marginBottom: 4 }]}>
                    {t(
                      "common:NoInstalacionSeleccionada"
                    )}
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* ─── Menú lateral ────────────────────────── */}

      <View
        style={[
          styles.menuContainer,
          {
            top: insets.top + 12,
          },
        ]}
      >
        <HamburgerMenu
          variant="inline"
          color="#FFFFFF"
          size={32}
        />
      </View>

      {/* ─── Aviso: misma lógica original ─────────── */}

      <AvisoAplicacionNoConfigurada
        visible={!sfarm}
        top={insets.top + 70}
        onPress={irAInstalaciones}
      />
    </View>
  );
};

// ─── Estilos ────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
    overflow: "hidden",
  },

  scrollContent: {
    flexGrow: 1,
  },

  // ─── Cabecera ──────────────────────────────────

  header: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 78,
  },

  headerCircleA: {
    position: "absolute",
    top: -90,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(255,255,255,0.08)",
  },

  headerCircleB: {
    position: "absolute",
    bottom: -110,
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  content: {
    width: "100%",
    maxWidth: 478,
    alignSelf: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    marginTop: -46,
  },

  menuContainer: {
    position: "absolute",
    left: 16,
    zIndex: 50,
  },

  // ─── Marca ─────────────────────────────────────

  brandContainer: {
    alignItems: "center",
    width: "100%",
    maxWidth: 430,
  },

  logoBadge: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,

    // Sombra nativa de iOS
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.15,
    shadowRadius: 14,
  },

  title: {
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1.5,
    textAlign: "center",
  },

  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  subtitleLine: {
    width: 22,
    height: 2,
    borderRadius: 2,
    backgroundColor: C.warm,
  },

  subtitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "rgba(255,255,255,0.85)",
    letterSpacing: 6,
    marginHorizontal: 12,
  },

  // ─── Tarjeta ───────────────────────────────────

  cardShadow: {
    width: "100%",
    borderRadius: 24,
    backgroundColor: C.surface,

    // Sombra nativa de iOS
    shadowColor: C.accentDeep,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.16,
    shadowRadius: 24,
  },

  card: {
    borderRadius: 24,
    padding: 20,
    overflow: "hidden",
    backgroundColor: C.surface,
  },

  cardPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.96,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  cardInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },

  // ─── Estado activo ─────────────────────────────

  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#E3F6EC",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  statusChipText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#1F8A5B",
    letterSpacing: 0.3,
  },

  dotWrapper: {
    width: 10,
    height: 10,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  dotHalo: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // ─── Información de instalación ───────────────

  // Igual que Android: textos más grandes y claros
  cardLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: C.accentMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },

  // Nombre de la granja: más grande, letras algo más juntas, mayúscula en
  // cada palabra ("prueba admin" → "Prueba Admin") y en el verde principal
  farmName: {
    fontFamily: "Poppins-Medium",
    fontSize: 27,
    lineHeight: 36,
    letterSpacing: -0.4,
    textTransform: "capitalize",
    color: C.accent,
    marginTop: 4,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  farmLocation: {
    fontSize: 15,
    color: C.muted,
    marginLeft: 4,
    flexShrink: 1,
  },

  // ─── Botón cambiar instalación ─────────────────

  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.accentSoft,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 18,
  },

  cardAction: {
    fontFamily: "Poppins-Medium",
    fontSize: 16,
    color: C.accent,
    flexShrink: 1,
  },

  actionChevron: {
    marginLeft: "auto",
  },

  // ─── Tarjeta centrada (igual que Android) ──────

  cardCentered: {
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 8,
  },

  iconBadgeCentered: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: C.accentSoft,
    borderWidth: 1,
    borderColor: "#C4E2E5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  textCenter: {
    textAlign: "center",
  },

  rowCenter: {
    justifyContent: "center",
  },

  statusChipCorner: {
    position: "absolute",
    top: 14,
    right: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  // ─── Sin instalación seleccionada ──────────────

  emptyState: {
    alignItems: "center",
    paddingVertical: 6,
  },

  warningBadge: {
    backgroundColor: C.warnBg,
    marginBottom: 14,
  },

  warningTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: C.inkSoft,
    textAlign: "center",
    marginBottom: 18,
  },

  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: C.accent,
  },

  ctaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
});