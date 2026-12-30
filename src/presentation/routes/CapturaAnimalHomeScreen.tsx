import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { consultarNumeroPiensosMaternidad } from '../../stores/apiApp';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../stores/authStore';
import { useApiMovilVersionStore } from '../../stores/useApiMovilVersionStore';
import { obtenerBaseUrlGuardada } from '../../stores/ipConfig';

// ─── Paleta verde azulado (igual que en Android) ─────────────────
// MORADO se mantiene de nombre para no tocar el resto del código, pero ahora es verde azulado
const MORADO = '#0E7C86';
const BRAND = '#0E7C86';
const BRAND_DARK = '#0A5F67';
const BRAND_SOFT = '#E0F2F3';
const BRAND_BORDER = '#C4E2E5';
const TEXTO = '#0B4F56';
const TEXTO_SECUNDARIO = '#6B7280';
const FONDO = '#0E7C86';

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

function TarjetaFuncionalidad({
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
  // Igual que Android: sin raya de color, icono arriba, título en medio y subtítulo abajo.
  // color / fondoIcono se mantienen en las props pero se usa la paleta común.
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 26,
        marginBottom: 18,
        shadowColor: BRAND_DARK,
        shadowOpacity: 0.16,
        shadowRadius: 20,
        shadowOffset: {
          width: 0,
          height: 10,
        },
      }}
    >
      <View
        style={{
          alignItems: 'center',
          paddingTop: 16,
          paddingBottom: 16,
          paddingHorizontal: 22,
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: BRAND_SOFT,
            borderWidth: 1,
            borderColor: BRAND_BORDER,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
          }}
        >
          <Ionicons
            name={icono as any}
            size={24}
            color={BRAND}
          />
        </View>

        <Text
          style={[
            {
              fontSize: 21,
              lineHeight: 26,
              textAlign: 'center',
            },
            ESTILOS_TITULO[ESTILO_TITULO].titulo,
          ]}
          numberOfLines={2}
        >
          {titulo}
        </Text>

        <Text
          style={[
            {
              marginTop: 4,
              fontSize: 13.5,
              color: '#9AA3AF',
              textAlign: 'center',
              lineHeight: 19,
              fontWeight: '400',
            },
            ESTILOS_TITULO[ESTILO_TITULO].subtitulo,
          ]}
          numberOfLines={2}
        >
          {descripcion}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export const CapturaAnimalHomeScreen = ({ navigation }: any) => {
  const { t } = useTranslation();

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

  const [numeroPiensosMaternidad, setNumeroPiensosMaternidad] =
    useState<number | null>(null);

  const [modalPermisoVisible, setModalPermisoVisible] =
    useState(false);

  const [modalVersionVisible, setModalVersionVisible] =
    useState(false);

  const mostrarAvisoServidorDesactualizado =
    versionComprobada &&
    !compatibleActual;

  const cargarNumeroPiensosMaternidad = useCallback(async () => {
    try {
      const numero = await consultarNumeroPiensosMaternidad();

      console.log('Número piensos maternidad:', numero);

      setNumeroPiensosMaternidad(numero);
    } catch (error) {
      console.log('No se pudo consultar el número de piensos:', error);

      setNumeroPiensosMaternidad(null);
    }
  }, []);

  const comprobarVersionServidor = useCallback(async () => {
    const baseUrlGuardada = await obtenerBaseUrlGuardada();

    if (!baseUrlGuardada) {
      limpiarVersionActual();
      return;
    }

    await consultarVersionApiMovil();
  }, [consultarVersionApiMovil, limpiarVersionActual]);
  useFocusEffect(
    useCallback(() => {
      cargarNumeroPiensosMaternidad();
      comprobarVersionServidor();
    }, [cargarNumeroPiensosMaternidad, comprobarVersionServidor]),
  );
  const bloquearSiNoEsAdmin = () => {
    if (!esAdmin) {
      setModalPermisoVisible(true);
      return true;
    }

    return false;
  };
  const bloquearSiVersionNoCompatible = async () => {
    const infoVersion = await consultarVersionApiMovil();

    if (!infoVersion.compatible) {
      setModalVersionVisible(true);
      return true;
    }

    return false;
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: FONDO,
      }}
    >
      {/* Fondo degradado como en Android */}
      <GradientBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 22,
          paddingBottom: 100,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 390,
            alignSelf: 'center',
          }}
        >
          <Text
            style={{
              fontSize: 15,
              color: 'rgba(255,255,255,0.9)',
              textAlign: 'center',
              marginBottom: 18,
              fontWeight: '600',
              letterSpacing: 0.3,
            }}
          >
            {t('capturaAnimalHome.selectOption')}
          </Text>

          {mostrarAvisoServidorDesactualizado && (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setModalVersionVisible(true)}
              style={{
                backgroundColor: '#FEF2F2',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: '#FECACA',
                paddingHorizontal: 15,
                paddingVertical: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                marginBottom: 14,
                shadowColor: '#991B1B',
                shadowOpacity: 0.08,
                shadowRadius: 8,
                shadowOffset: {
                  width: 0,
                  height: 3,
                },
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#FEE2E2',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={28}
                  color="#DC2626"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: '#7F1D1D',
                    fontSize: 13,
                    fontWeight: '700',
                    lineHeight: 18,
                  }}
                >
                  {errorVersion ||
                    t('capturaAnimalHome.serverOutdatedText', {
                      defaultValue:
                        'Esta funcionalidad no es soportada por la versión actual del servidor CTIFEED. Actualice para el uso de esta aplicación.',
                    })}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          <TarjetaFuncionalidad
            titulo={t('capturaAnimalHome.unfedAnimalsTitle')}
            descripcion={t('capturaAnimalHome.unfedAnimalsDescription')}
            icono="alert-circle-outline"
            color="#EA580C"
            fondoIcono="#FFEDD5"
            onPress={async () => {
              if (await bloquearSiVersionNoCompatible()) return;

              navigation.navigate('AnimalesNoAlimentados');
            }}
          />

          <TarjetaFuncionalidad
            titulo={t('capturaAnimalHome.animalStatusTitle')}
            descripcion={t('capturaAnimalHome.animalStatusDescription')}
            icono="pulse-outline"
            color="#BE123C"
            fondoIcono="#FFE4E6"
            onPress={async () => {
              if (await bloquearSiVersionNoCompatible()) return;

              navigation.navigate('EstadoAnimal');
            }}
          />

          {numeroPiensosMaternidad === 2 ? (
            <TarjetaFuncionalidad
              titulo={t('capturaAnimalHome.twoFeedsTitle')}
              descripcion={t('capturaAnimalHome.twoFeedsDescription')}
              icono="funnel-outline"
              color="#7C3AED"
              fondoIcono="#F3E8FF"
              onPress={async () => {
                if (await bloquearSiVersionNoCompatible()) return;

                navigation.navigate('CambioPiensoMaternidad');
              }}
            />
          ) : null}

          {/* Separador "Atajos" como en Android: chip blanco entre dos líneas */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 2,
              marginBottom: 16,
              gap: 10,
            }}
          >
            <View
              style={{
                flex: 1,
                height: 1,
                backgroundColor: 'rgba(255,255,255,0.7)',
              }}
            />

            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.92)',
                borderRadius: 20,
                paddingHorizontal: 12,
                paddingVertical: 4,
              }}
            >
              <Text
                style={{
                  color: BRAND_DARK,
                  fontSize: 11.5,
                  fontWeight: '700',
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}
              >
                {t('capturaAnimalHome.shortcuts', { defaultValue: 'Atajos' })}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                height: 1,
                backgroundColor: 'rgba(255,255,255,0.7)',
              }}
            />
          </View>

          <TarjetaFuncionalidad
            titulo={t('capturaAnimalHome.birthCaptureTitle')}
            descripcion={t('capturaAnimalHome.birthCaptureDescription')}
            icono="clipboard-outline"
            color="#0F766E"
            fondoIcono="#DDF3EF"
            onPress={async () => {
              if (await bloquearSiVersionNoCompatible()) return;

              if (bloquearSiNoEsAdmin()) return;

              navigation.navigate('CapturaDatosMaternidad');
            }}
          />

        </View>
      </ScrollView>

      <Modal
        visible={modalPermisoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalPermisoVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 24,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 390,
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 5 },
            }}
          >
            <View
              style={{
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: BRAND_SOFT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={28}
                  color={MORADO}
                />
              </View>

              <Text
                style={{
                  fontSize: 23,
                  fontWeight: '900',
                  color: TEXTO,
                  textAlign: 'center',
                }}
              >
                {t('capturaAnimalHome.modalReadOnlyTitle', {
                  defaultValue: 'Permiso solo lectura',
                })}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 16,
                color: TEXTO_SECUNDARIO,
                textAlign: 'center',
                lineHeight: 23,
                marginBottom: 22,
                fontWeight: '600',
              }}
            >
              {t('capturaAnimalHome.modalReadOnlyText', {
                defaultValue:
                  'Tu usuario no tiene permisos de administrador para acceder a esta funcionalidad.',
              })}
            </Text>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setModalPermisoVisible(false)}
              style={{
                height: 44,
                borderRadius: 14,
                backgroundColor: MORADO,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: '900',
                }}
              >
                {t('capturaAnimalHome.accept', {
                  defaultValue: 'Aceptar',
                })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={modalVersionVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVersionVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 24,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 390,
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 5 },
            }}
          >
            <View
              style={{
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#FEE2E2',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Ionicons
                  name="warning-outline"
                  size={28}
                  color="#DC2626"
                />
              </View>

              <Text
                style={{
                  fontSize: 23,
                  fontWeight: '900',
                  color: TEXTO,
                  textAlign: 'center',
                }}
              >
                {t('capturaAnimalHome.serverOutdatedTitle', {
                  defaultValue: 'Servidor CTIFEED desactualizado',
                })}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 16,
                color: TEXTO_SECUNDARIO,
                textAlign: 'center',
                lineHeight: 23,
                marginBottom: 22,
                fontWeight: '600',
              }}
            >
              {errorVersion ||
                t('capturaAnimalHome.serverOutdatedText', {
                  defaultValue:
                    'Esta funcionalidad no es soportada por la versión actual del servidor CTIFEED. Actualice para el uso de esta aplicación.',
                })}
            </Text>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setModalVersionVisible(false)}
              style={{
                height: 44,
                borderRadius: 14,
                backgroundColor: '#DC2626',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontWeight: '900',
                }}
              >
                {t('capturaAnimalHome.accept', {
                  defaultValue: 'Aceptar',
                })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};