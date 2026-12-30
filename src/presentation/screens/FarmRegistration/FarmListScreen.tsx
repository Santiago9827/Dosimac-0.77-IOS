import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Appbar, Button, Caption, Divider, List, RadioButton, Switch } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { FlatList } from 'react-native-gesture-handler';
import { FarmScreen } from './FarmScreen';
import { farmFacility } from '../../../sharedTypes/farmInterface';
import { farmStore } from '../../../stores/store';
import { vglobal } from '../../../sharedTypes/globlaVars';
import { useAuthStore } from '../../../stores/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { GetFarmsList, InicialiceFarmDataTable, GetFarmDataById } from '../../../FarmDB/farmsDB';
import { guardarBaseUrlDesdeServerIp, validarInstalacionActiva } from '../../../stores/ipConfig';
import { sincronizarSesionInstalacion } from './sincronizarSesionInstalacion';
import { Camera, CameraType } from 'react-native-camera-kit';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

// interface farmFacility {
//   name: String;
//   location: String;
//   province: String;
//   userName: String;
//   password: String;
//   ssid: String;
//   wifiPassword: String;
//   serverIp: String;
//   id: number;
// }


// ─── Paleta de colores ──────────────────────────────────────

const PRIMARY = '#0E7C86';
const WARM = '#E8930C';

// Mezcla un color con blanco para obtener un fondo opaco
const tintOpaco = (hex: string, amount: number) => {
  const clean = String(hex ?? '').replace('#', '');

  if (clean.length !== 6) return '#FFFFFF';

  const mix = (i: number) => {
    const c = parseInt(clean.slice(i, i + 2), 16);

    return Math.round(255 - (255 - c) * amount)
      .toString(16)
      .padStart(2, '0');
  };

  return `#${mix(0)}${mix(2)}${mix(4)}`;
};

// ─── Fondo degradado ───────────────────────────────────────

const GRADIENT_STOPS: [number, string][] = [
  [0, '#0A5F67'],
  [0.32, '#0E7C86'],
  [0.58, '#86C4C9'],
  [0.82, '#E2F0F1'],
  [1, '#F3F7F8'],
];

const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '');

  return [0, 2, 4].map((i) =>
    parseInt(h.slice(i, i + 2), 16)
  );
};

const colorAt = (p: number) => {
  for (let i = 0; i < GRADIENT_STOPS.length - 1; i++) {
    const [p1, c1] = GRADIENT_STOPS[i];
    const [p2, c2] = GRADIENT_STOPS[i + 1];

    if (p >= p1 && p <= p2) {
      const k = (p - p1) / (p2 - p1);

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
          position: 'absolute',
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

export const FarmListScreen = ({ navigation, route }) => {

  // const navigation = useNavigation();
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [farms, setFarms] = useState<farmFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalConexionVisible, setModalConexionVisible] = useState(false);
  const [modalConexionTipo, setModalConexionTipo] = useState<'loading' | 'success' | 'error'>('loading');
  const [modalConexionTitulo, setModalConexionTitulo] = useState('');
  const [modalConexionTexto, setModalConexionTexto] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [qrEscaneado, setQrEscaneado] = useState(false);

  const timerModalConexionRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrarModalConexion = (
    tipo: 'loading' | 'success' | 'error',
    titulo: string,
    texto: string,
    autocerrar = false
  ) => {
    if (timerModalConexionRef.current) {
      clearTimeout(timerModalConexionRef.current);
    }

    setModalConexionTipo(tipo);
    setModalConexionTitulo(titulo);
    setModalConexionTexto(texto);
    setModalConexionVisible(true);

    if (autocerrar) {
      timerModalConexionRef.current = setTimeout(() => {
        setModalConexionVisible(false);
      }, 2000);
    }
  };

  useEffect(() => {
    return () => {
      if (timerModalConexionRef.current) {
        clearTimeout(timerModalConexionRef.current);
      }
    };
  }, []);

  const cerrarModalConexion = () => {
    if (timerModalConexionRef.current) {
      clearTimeout(timerModalConexionRef.current);
    }

    setModalConexionVisible(false);
  };

  const sfarm = farmStore((state) => state.farm);
  const sfarmId = farmStore((state) => state.farmId);
  // const UseSetFarm=farmStore((state)=> state.UseSetFarm);
  const UseSetFarmId = farmStore((state) => state.UseSetFarmId);
  const UseSetNewFarm = farmStore((state) => state.UseSetNewFarm);
  const farmDataChange = farmStore((state) => state.farmDataChange);
  const resetFarm = farmStore((state) => state.resetFarm);
  const setFirstElment = farmStore((state) => state.setFirstElement);
  const UseSetFirstElement = farmStore((state) => state.UseSetFirstElement);
  const UseSetFarmsAmount = farmStore((state) => state.UseSetFarmsAmount);
  const farmsAmount = farmStore((state) => state.farmsAmount);

  //const token = useAuthStore((s) => s.token);

  const goToHome = () => {
    const parent = navigation.getParent?.();

    if (parent?.navigate) {
      parent.navigate('AltaDispositivosHome');
      return;
    }

    navigation.navigate('AltaDispositivosHome');
  };


  // const navigator=useNavigation();

  const fetchFarms = React.useCallback(async () => {
    setLoading(true);
    try {
      await InicialiceFarmDataTable();

      const list = await GetFarmsList();   // puede lanzar error si hay SQL mal
      setFarms(list ?? []);
      UseSetFarmsAmount(list?.length ?? 0);
    } catch (e) {
      console.log('GetFarmsList ERR', e);
      setFarms([]);                        // fuerza vacío
    } finally {
      setLoading(false);                   // SIEMPRE baja el loading
    }
  }, [UseSetFarmsAmount]);

  useFocusEffect(
    React.useCallback(() => {
      fetchFarms();
      return () => { };
    }, [fetchFarms, farmDataChange])
  );

  useEffect(() => {
    const selectedId = sfarm?.id;
    if (selectedId && farms.some(f => f.id === selectedId)) {
      setValue(String(selectedId));
    } else if (farms.length > 0) {
      setValue(String(farms[0].id));
      UseSetNewFarm(farms[0].id);
    } else {
      setValue('');
    }
  }, [sfarm?.id, farms, UseSetNewFarm]);



  // useEffect(() => {
  //    const fetchFarms = async () => {
  //     const farmsList = await GetFarmsList();
  //      setFarms(farmsList);
  //   /};
  //    fetchFarms();
  //   console.log('reder farmlist', sfarm);

  //  (if farms.length===0)

  //   if (sfarm)
  //     setValue(sfarm.id.toString());
  //   else {
  //     setValue('1');
  //     if (farms.length > 0)
  //       UseSetNewFarm(farms[0].id);
  //   }

  //   console.log('use efect de farmlist');

  // }, []);

  // useFocusEffect(
  //   React.useCallback(() => {
  //     fetchFarms();
  //     if (farms.length === 1) {
  //       UseSetNewFarm(farms[0].id);
  //       setValue('1');
  //     }

  //     if (vglobal.coinciden)
  //       console.log('setFirstElment true')
  //     else
  //       console.log('setFirstElment false')

  //     if (vglobal.coinciden) {
  //       vglobal.coinciden = false;
  //       if ((farms.length > 0)) {
  //         UseSetNewFarm(farms[0].id);
  //         console.log(farms[0].id)
  //         setValue(farms[0].id.toString());
  //         UseSetFirstElement(false);
  //       }
  //     }
  //     if (farms.length === 0) {
  //       // resetFarm();

  //     }
  //      if (farmDataChange)
  //     // farmsList
  //     //Alert.alert('Screen was focused');
  //     // Do something when the screen is focused
  //     console.log('screen was focused');
  //     return () => {
  //       // Alert.alert('Screen was unfocused');
  //       // Do something when the screen is unfocused
  //       // Useful for cleanup functions
  //     };
  //   }, [])
  // );

  const handleRender = (item: farmFacility) => {
    return (
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: 'lightblue' }}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', textAlign: 'left' }}>{item.name}</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: 'lightblue' }}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', textAlign: 'left' }}>{item.location}</Text>
        </View>
        <View style={{ flex: 1, backgroundColor: 'lightblue' }}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', textAlign: 'left' }}>{item.province}</Text>
        </View>
      </View>
    );


  };


  const listRedernItem = (item: farmFacility) => {
    return (<View style={{ flexDirection: 'row', paddingBottom: 10 }}>
      <Text>{item.name}</Text>
      <Text>{item.location}</Text>
      <Text>{item.province}</Text>
      {/* <Text>{item.userName}</Text>
      <Text>{item.password}</Text>
      <Text>{item.ssid}</Text>
      <Text>{item.wifiPassword}</Text>
      <Text>{item.serverIp}</Text> */}


    </View>);

  };

  const seleccionarInstalacion = async (item: farmFacility) => {
    try {
      setValue(String(item.id));
      UseSetNewFarm(item.id);


      mostrarModalConexion(
        'loading',
        t('conectando'),
        t('conectandoInstalacionSeleccionada')
      );

      const instalacionCompleta = await GetFarmDataById(item.id);

      if (!instalacionCompleta) {
        mostrarModalConexion(
          'error',
          t('noSeHaPodidoConectar'),
          t('noDatosInstalacion')
        );
        return;
      }

      const serverIpLimpia = String(instalacionCompleta.serverIp ?? '').trim();

      if (!serverIpLimpia) {
        mostrarModalConexion(
          'error',
          t('ipNoConfigurada'),
          t('instalacionSinServerIp')
        );
        return;
      }

      await guardarBaseUrlDesdeServerIp(serverIpLimpia);

      const disponibilidad = await validarInstalacionActiva();

      if (!disponibilidad.ok) {
        mostrarModalConexion(
          'error',
          'No se ha podido conectar',
          disponibilidad.mensaje ||
          t('noPuedeConectarInstalacionSeleccionada'));
        return;
      }

      const resultadoSesion = await sincronizarSesionInstalacion(instalacionCompleta);

      if (!resultadoSesion.ok) {
        mostrarModalConexion(
          'error',
          t('noSeHaPodidoConectar'),
          resultadoSesion.mensaje ||
          t('revisaIpUsuarioClave')
        );
        return;
      }

      if (resultadoSesion.tipo === 'sin_login') {
        mostrarModalConexion(
          'success',
          t('instalacionSeleccionada'),
          t('ipAplicadaSinCredenciales'),
          true
        );
        return;
      }

      mostrarModalConexion(
        'success',
        t('conexionExitosa'),
        t('instalacionConectadaCorrectamente'),
        true
      );

      console.log('Instalación activa:', instalacionCompleta.name);
      console.log('Disponibilidad:', disponibilidad.tipo);
      console.log('Sesión:', resultadoSesion.tipo);
    } catch (error: any) {
      console.log('Error seleccionando instalación', error);

      mostrarModalConexion(
        'error',
        t('noSeHaPodidoConectar'),
        error?.message || t('errorConectarInstalacion')
      );
    }
  };

  const handleRender2 = (item: farmFacility) => {
    const seleccionada = value === item.id.toString();

    const ubicacion = [item.location, item.province]
      .map((v) => String(v ?? '').trim())
      .filter(Boolean)
      .join(' · ');

    return (
      <Pressable
        onPress={() =>
          navigation.navigate('Farm detalils', {
            id: item.id,
            isNewFarm: false,
            SetectedValue: Number(value),
          })
        }
        style={({ pressed }) => [
          styles.farmCard,

          seleccionada && {
            borderColor: PRIMARY,
            backgroundColor: tintOpaco(PRIMARY, 0.05),
          },

          pressed && styles.farmCardPressed,
        ]}
      >
        {/* Icono de instalación */}
        <View
          style={[
            styles.farmIconBadge,
            {
              backgroundColor: seleccionada
                ? PRIMARY
                : tintOpaco(PRIMARY, 0.12),
            },
          ]}
        >
          <Ionicons
            name="business-outline"
            size={22}
            color={seleccionada ? '#FFFFFF' : PRIMARY}
          />
        </View>

        {/* Información de la instalación */}
        <View style={styles.farmInfo}>
          <View style={styles.farmTitleRow}>
            <Text
              style={styles.farmName}
              numberOfLines={1}
            >
              {item.name}
            </Text>

            {seleccionada && (
              <View style={styles.activePill}>
                <View style={styles.activeDot} />

                <Text style={styles.activePillText}>
                  {t('common:Activa', {
                    defaultValue: 'Activa',
                  })}
                </Text>
              </View>
            )}
          </View>

          {!!ubicacion && (
            <View style={styles.farmLocationRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={WARM}
              />

              <Text
                style={styles.farmLocation}
                numberOfLines={1}
              >
                {ubicacion}
              </Text>
            </View>
          )}
        </View>

        {/* Selector de instalación */}
        <Pressable
          hitSlop={12}
          accessibilityRole="radio"
          accessibilityState={{
            checked: seleccionada,
          }}
          accessibilityLabel={item.name}
          onPress={(event) => {
            event.stopPropagation();
            seleccionarInstalacion(item);
          }}
          style={styles.radioTouch}
        >
          <View
            style={[
              styles.radioOuter,
              {
                borderColor: seleccionada
                  ? PRIMARY
                  : '#C3CAD6',
              },
            ]}
          >
            {seleccionada && (
              <View
                style={[
                  styles.radioInner,
                  {
                    backgroundColor: PRIMARY,
                  },
                ]}
              />
            )}
          </View>
        </Pressable>
      </Pressable>
    );
  };
  const renderEmptyList = () => {
    return (
      <View style={styles.nodataContainer}>
        <View style={styles.nodataIcon}>
          <Ionicons
            name="business-outline"
            size={34}
            color={PRIMARY}
          />
        </View>

        <Text style={styles.nodata}>
          {t('common:Nodata')}
        </Text>

        <View style={styles.nodataActions}>
          {/* Añadir instalación */}
          <Pressable
            style={({ pressed }) => [
              styles.nodataButton,
              pressed && styles.farmCardPressed,
            ]}
            onPress={() =>
              navigation.navigate('Farm detalils', {
                id: 0,
                isNewFarm: true,
                SetectedValue: 0,
              })
            }
          >
            <Ionicons
              name="add"
              size={18}
              color={PRIMARY}
            />

            <Text style={styles.nodataButtonText}>
              {t('common:Anadir', {
                defaultValue: 'Añadir',
              })}
            </Text>
          </Pressable>

          {/* Escanear código QR */}
          <Pressable
            style={({ pressed }) => [
              styles.nodataButtonOutline,
              pressed && styles.farmCardPressed,
            ]}
            onPress={abrirScannerQR}
          >
            <Ionicons
              name="scan-outline"
              size={18}
              color="#FFFFFF"
            />

            <Text style={styles.nodataButtonOutlineText}>
              {t('common:EscanearQR', {
                defaultValue: 'Escanear QR',
              })}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };
  const normalizarCampoQR = (valor: any) => {
    if (valor === null || valor === undefined) {
      return '';
    }

    return String(valor);
  };

  const obtenerInstalacionDesdeQR = (contenido: any) => {
    const tipo = String(contenido?.type ?? '').trim();
    const version = Number(contenido?.version);

    if (tipo !== 'DOSIMAC_INSTALLATION') {
      throw new Error(
        `${t('qr.tipoIncorrecto')}: ${tipo || t('qr.vacio')}`
      );
    }

    if (version !== 1) {
      throw new Error(
        `${t('qr.versionIncorrecta')}: ${contenido?.version ?? t('qr.vacia')}`
      );
    }

    if (!contenido?.data || typeof contenido.data !== 'object') {
      throw new Error(t('qr.sinDatosInstalacion'));
    }

    const data = contenido.data;

    return {
      name: normalizarCampoQR(data.name),
      location: normalizarCampoQR(data.location),
      province: normalizarCampoQR(data.province),
      serverIp: normalizarCampoQR(data.serverIp),
      userName: normalizarCampoQR(data.userName),
      password: normalizarCampoQR(data.password),
      ssid: normalizarCampoQR(data.ssid),
      wifiPassword: normalizarCampoQR(data.wifiPassword),
    };
  };

  const abrirScannerQR = async () => {
    setQrEscaneado(false);

    const estadoCamara = await check(PERMISSIONS.IOS.CAMERA);

    if (estadoCamara === RESULTS.GRANTED) {
      setScannerVisible(true);
      return;
    }

    const nuevoEstado = await request(PERMISSIONS.IOS.CAMERA);

    if (nuevoEstado !== RESULTS.GRANTED) {
      mostrarModalConexion(
        'error',
        t('permisoCamaraNecesario'),
        t('permisoCamaraQrTexto')
      );
      return;
    }

    setScannerVisible(true);
  };

  const cerrarScannerQR = () => {
    setScannerVisible(false);
    setQrEscaneado(false);
  };

  const procesarCodigoQR = (event: any) => {
    if (qrEscaneado) {
      return;
    }

    setQrEscaneado(true);

    let textoQR = '';

    try {
      textoQR = String(event?.nativeEvent?.codeStringValue ?? '').trim();

      if (!textoQR) {
        throw new Error(t('qr.leidoVacio'));
      }

      textoQR = textoQR.replace(/^\uFEFF/, '');

      const prefijo = 'DOSIMAC_INSTALLATION::';

      if (!textoQR.startsWith(prefijo)) {
        throw new Error(
          t('qrNoEsInstalacionDosimac')
        );
      }

      const jsonLimpio = textoQR.replace(prefijo, '');
      const contenido = JSON.parse(jsonLimpio);

      const instalacionImportada = obtenerInstalacionDesdeQR(contenido);

      setScannerVisible(false);
      setQrEscaneado(false);

      navigation.navigate('Farm detalils', {
        id: 0,
        isNewFarm: true,
        SetectedValue: Number(value) || 0,
        importedFarm: instalacionImportada,
      });
    } catch (error: any) {
      setScannerVisible(false);
      setQrEscaneado(false);

      mostrarModalConexion(
        'error',
        t('qrNoValido'),
        error?.message || t('qr.noContieneInstalacionValida')
      );
    }
  };

  return (
    <View style={styles.screen}>
      {/* Fondo degradado fijo */}
      <GradientBackground />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.screenContent}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
      >
        {/* ─── Cabecera ──────────────────────────── */}

        <Appbar.Header style={styles.appbar}>
          <Appbar.BackAction
            color="#FFFFFF"
            onPress={goToHome}
          />

          <Appbar.Content
            title={t('common:Lista_instalaciones')}
            titleStyle={styles.appbarTitle}
          />

          <Appbar.Action
            color="#FFFFFF"
            accessibilityLabel={t('qr.escanearQrInstalacion')}
            icon={({ size, color }) => (
              <Ionicons
                name="scan-outline"
                size={size}
                color={color}
              />
            )}
            onPress={abrirScannerQR}
          />

          <Appbar.Action
            color="#FFFFFF"
            icon="add"
            onPress={() => {
              navigation.navigate('Farm detalils', {
                id: 0,
                isNewFarm: true,
                SetectedValue: 0,
              });
            }}
          />
        </Appbar.Header>

        {/* ─── Lista de instalaciones ────────────── */}

        <RadioButton.Group
          value={value}
          onValueChange={(nuevoValor) => {
            const instalacionSeleccionada = farms.find(
              (farm) =>
                String(farm.id) === String(nuevoValor)
            );

            if (instalacionSeleccionada) {
              seleccionarInstalacion(instalacionSeleccionada);
            }
          }}
        >
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator
                size="large"
                color="#FFFFFF"
              />
            </View>
          ) : farms.length === 0 ? (
            renderEmptyList()
          ) : (
            <View style={styles.listContainer}>
              {/* Contador de instalaciones */}
              <Text style={styles.listHeader}>
                {farms.length}{' '}
                {farms.length === 1
                  ? t('common:instalacion', {
                    defaultValue: 'instalación',
                  })
                  : t('common:instalaciones', {
                    defaultValue: 'instalaciones',
                  })}
              </Text>

              {farms.map((item) => (
                <View key={item.id}>
                  {handleRender2(item)}
                </View>
              ))}
            </View>
          )}
        </RadioButton.Group>

        {/* ─── Modal escáner QR: original de iOS ─── */}

        <Modal
          visible={scannerVisible}
          transparent={false}
          animationType="slide"
          onRequestClose={cerrarScannerQR}
        >
          <View style={styles.scannerContainer}>
            <Appbar.Header elevated>
              <Appbar.BackAction
                onPress={cerrarScannerQR}
              />

              <Appbar.Content
                title={t('qr.escanearInstalacion')}
              />
            </Appbar.Header>

            <View style={styles.scannerBody}>
              <Camera
                style={styles.scannerCamera}
                cameraType={CameraType.Back}
                scanBarcode={true}
                showFrame={true}
                laserColor="red"
                frameColor="white"
                onReadCode={procesarCodigoQR}
              />

              <View style={styles.scannerInfoBox}>
                <Ionicons
                  name="qr-code-outline"
                  size={34}
                  color="#FFFFFF"
                />

                <Text style={styles.scannerInfoTitle}>
                  {t('escaneaCodigoQr')}
                </Text>

                <Text style={styles.scannerInfoText}>
                  {t('colocaQrInstalacionCamara')}
                </Text>
              </View>
            </View>
          </View>
        </Modal>

        {/* ─── Modal de conexión ─────────────────── */}

        <Modal
          visible={modalConexionVisible}
          transparent
          animationType="fade"
          onRequestClose={cerrarModalConexion}
        >
          <View style={styles.modalConexionOverlay}>
            <View style={styles.modalConexionCard}>
              <View
                style={[
                  styles.modalConexionIconBox,
                  {
                    backgroundColor:
                      modalConexionTipo === 'success'
                        ? '#DCFCE7'
                        : modalConexionTipo === 'error'
                          ? '#FEE2E2'
                          : '#E0F2FE',
                  },
                ]}
              >
                {modalConexionTipo === 'loading' ? (
                  <ActivityIndicator
                    size="large"
                    color="#0891B2"
                  />
                ) : (
                  <Ionicons
                    name={
                      modalConexionTipo === 'success'
                        ? 'checkmark-circle-outline'
                        : 'alert-circle-outline'
                    }
                    size={44}
                    color={
                      modalConexionTipo === 'success'
                        ? '#16A34A'
                        : '#DC2626'
                    }
                  />
                )}
              </View>

              <Text style={styles.modalConexionTitulo}>
                {modalConexionTitulo}
              </Text>

              <Text style={styles.modalConexionTexto}>
                {modalConexionTexto}
              </Text>

              {modalConexionTipo === 'error' && (
                <Pressable
                  style={styles.modalConexionBotonError}
                  onPress={cerrarModalConexion}
                >
                  <Text style={styles.modalConexionBotonTexto}>
                    {t('Aceptar')}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </Modal>
      </ScrollView>
    </View>
  );
};


const styles = StyleSheet.create({
  boton: {
    backgroundColor: 'lightgray',
    padding: 10,
    borderRadius: 5,
    margin: 3,
    marginHorizontal: 10,
    color: 'black',

  },
  lista: {
    backgroundColor: 'lightblue',
    fontSize: 10,

    color: 'black',
    padding: 10,
  },
  container: { flex: 1, paddingTop: 10, paddingHorizontal: 10, backgroundColor: '#fff' },
  head: { height: 44, backgroundColor: 'lavender', fontSize: 30 },
  row: { height: 40, backgroundColor: 'lightyellow' },
  headerContainer: {
    flex: 1,
    backgroundColor: 'lightgreen',
    paddingHorizontal: 10,

  },
  headerText: {
    color: 'black',

    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'left',
    paddingVertical: 10,

  },


  radioContainer: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },


  // ─── Pantalla ─────────────────────────────────

  screen: {
    flex: 1,
    backgroundColor: '#F3F7F8',
  },

  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  screenContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },

  // ─── Cabecera ─────────────────────────────────

  appbar: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },

  appbarTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  loadingBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },

  // ─── Lista de instalaciones ───────────────────

  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },

  listHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginLeft: 4,
  },

  // ─── Tarjetas ─────────────────────────────────

  farmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',

    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 12,

    borderWidth: 1.5,
    borderColor: '#EDF0F5',

    // Sombras nativas de iOS
    shadowColor: '#243653',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },

  farmCardPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.95,
  },

  farmIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  farmInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 14,
    marginRight: 4,
  },

  farmTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  farmName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2D40',
    flexShrink: 1,
  },

  // ─── Indicador instalación activa ─────────────

  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F6EC',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
    flexShrink: 0,
  },

  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2FB67C',
    marginRight: 5,
  },

  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1F8A5B',
  },

  // ─── Ubicación ────────────────────────────────

  farmLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },

  farmLocation: {
    fontSize: 14,
    color: '#8692A5',
    marginLeft: 4,
    flexShrink: 1,
  },

  // ─── Selector circular ───────────────────────

  radioTouch: {
    paddingLeft: 8,
    paddingVertical: 4,
  },

  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  // ─── Estado vacío ─────────────────────────────

  nodataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
    paddingHorizontal: 24,
  },

  nodataIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  nodata: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 22,
  },

  nodataActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },

  nodataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },

  nodataButtonText: {
    color: PRIMARY,
    fontSize: 15,
    fontWeight: '700',
  },

  nodataButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  nodataButtonOutlineText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // ─── Modal de conexión ────────────────────────

  modalConexionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  modalConexionCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  modalConexionIconBox: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  modalConexionTitulo: {
    color: '#0F172A',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 10,
  },

  modalConexionTexto: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 23,
  },

  modalConexionBotonError: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },

  modalConexionBotonTexto: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },

  // ─── Escáner QR ───────────────────────────────

  scannerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },

  scannerBody: {
    flex: 1,
    backgroundColor: '#000000',
  },

  scannerCamera: {
    flex: 1,
    width: '100%',
  },

  scannerInfoBox: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 40,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
  },

  scannerInfoTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 10,
  },

  scannerInfoText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
  },
})




const itemLista: farmFacility[] = [
  {
    name: 'granja 1',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 1,
  },
  {
    name: 'granja 2',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 2,
  },
  {
    name: 'granja 3',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 3,
  },
  {
    name: 'granja 4',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 4,
  },
  {
    name: 'granja 5',
    location: 'churra 1234567890 1234567890 123456789',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 5,
  },
  {
    name: 'granja 6',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 6,
  },
  {
    name: 'granja 7',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 7,
  },
  {
    name: 'granja 8',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 8,
  },
  {
    name: 'granja 9',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 9,
  },

  {
    name: 'granja 10',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 10,
  },
  {
    name: 'granja 11',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 11,
  },
  {
    name: 'granja 12',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 12,
  },
  {
    name: 'granja 13',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 13,
  },
  {
    name: 'granja 14',
    location: 'churra',
    province: 'murcia',
    userName: 'Luis',
    password: '00000',
    ssid: 'miwifi',
    wifiPassword: '123456',
    serverIp: '192.168.1.1',
    id: 14,
  },
  {
    name: 'granja 15',
    location: 'santomera',
    province: 'alicante',
    userName: 'pedro',
    password: '777777',
    ssid: 'miwifi2',
    wifiPassword: '999999',
    serverIp: '192.168.1.2',
    id: 15,
  },
];