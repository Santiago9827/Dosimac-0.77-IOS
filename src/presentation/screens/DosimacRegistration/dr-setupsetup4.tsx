import React, { useEffect, useState } from 'react';
import { Dimensions, Image, Pressable, StyleSheet, View, ScrollView } from 'react-native';
import { Appbar, TextInput, Text, Button, Banner, Portal, Dialog, Divider, Menu, ActivityIndicator } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { farmStore, stmStore } from '../../../stores/store';
import {
  dosimacInfo,
  dosimacSetup,
  pcomActiveRequestState,
  pcomActiveSetupState,
  pcomCheckStatus,
  pcomSetDeviceId,
  pcomStopStateMachine
} from '../../../libraries/comunications/dosimacBleMessages';
import { globals } from '../../../sharedTypes/globlaVars';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
// ─── Estética: misma paleta y degradado que el resto de la app ───
const PRIMARY = '#0E7C86';
const PRIMARY_DARK = '#0A5F67';
const TITLE = '#0B4F56';
const MUTED = '#64748B';
const SOFT = '#E0F2F3';
const SOFT_BORDER = '#C4E2E5';
const WARM = '#E8930C';
const WARM_SOFT = '#FDF1DF';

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

// Fila de dato de la card de información (icono + etiqueta + valor)
const InfoRow = ({ icon, label, value }: { icon: any; label: string; value: string }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoRowIcon}>
      <MaterialCommunityIcons name={icon} size={16} color={PRIMARY} />
    </View>
    <Text style={styles.infoRowLabel}>{label}</Text>
    <Text style={styles.infoRowValue} numberOfLines={1}>{value}</Text>
  </View>
);



const errorList = [
  { id: 0, msg: 'Sin accion' },
  { id: 1, msg: 'Nombre WIFI no configurado (SSID)' },
  { id: 2, msg: 'Conectando con router' },
  { id: 3, msg: 'Error en la conexion con el router (SSID, password)' },
  { id: 4, msg: 'Conectado con router, pendiente de conexion con el servidor' },
  { id: 5, msg: 'Error en la conexion con el servidor. Revise la IP' },
  { id: 6, msg: 'Conectado con servidor, pendiente de respuesta' },
  { id: 7, msg: 'Corral ocupado' },
  { id: 8, msg: 'Corral desconocido' },
  { id: 9, msg: 'Corral no existente' },
  { id: 10, msg: 'Error desconocido' },
  { id: 11, msg: 'Corral configurado' },
  { id: 12, msg: 'Timeout sin respuesta del servidor' },
  { id: 13, msg: 'Equipo ya asociado a otro corral' },

  // REV20261202 - Nuevos errores del router
  { id: 14, msg: 'Tiempo de espera al conectar con el router' },
  { id: 15, msg: 'Contraseña WIFI incorrecta' },
  { id: 16, msg: 'No se encuentra la red WIFI (SSID)' },
  { id: 17, msg: 'Fallo en la conexión con el router' },
  { id: 18, msg: 'Otros errores de conexión con el router' },
  { id: 19, msg: 'Conexión WIFI desconectada' }
];

export const DRSetup = ({ navigation, route }) => {
  const { t } = useTranslation();

  const [corral, setCorral] = useState('');
  const [deviceNumber, setDeviceNumber] = useState('');

  const [visible, setVisible] = useState(false);
  const [visibleMenu, setVisibleMenu] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [hasTag, setHasTag] = useState(false);

  const [sendVisible, setSendVisible] = useState(false);
  const [waitingSetting, setWaitingSetting] = useState(true);
  const [tagVisible, setTagVisible] = useState(false);

  const [nfcTag, setNfcTag] = useState('');

  // Lo que reflejamos en UI del estado del equipo
  const [dInfoComState, setDInfoComState] = useState(0);
  const [dInfomanState, setDInfomanState] = useState(0);

  // Mensajería de envío
  const [sendHasMsg, setSendHasMsg] = useState(false);
  const [sendMsg, setSendMsg] = useState('');
  const [sendHasError, setSendHasError] = useState(false);

  // 0: no inicia, 1: configurando, 2: terminada
  const [configState, setConfigState] = useState(0);
  const [tick, setTick] = useState(0);

  // Store
  // Store
  const stmJob = stmStore((state) => state.jobId);
  const stmError = stmStore((state) => state.error);

  const sfarm = farmStore((state) => state.farm);
  // Listener de salida de pantalla: parar FSM
  // useEffect(() => {
  //   const unsubscribe = navigation.addListener('transitionStart', (e) => {
  //     if (e.data.closing) {
  //       pcomStopStateMachine();
  //     }
  //   });
  //   return unsubscribe;
  // }, [navigation]);

  // Arranque: setear deviceId y arrancar la FSM de request si está idle
  useEffect(() => {
    if (stmJob === 0) {
      pcomSetDeviceId(route.params.id);
      pcomActiveRequestState();
    }
  }, [stmJob, route?.params?.id]);

  // Polling suave para leer estado del módulo y reflejar en UI
  useEffect(() => {
    const timer = setTimeout(() => {
      setTick((s) => s + 1);

      const ms = pcomCheckStatus(); // ← lectura del estado global (solo lectura)
      setDInfoComState(ms.dInfoComState);
      setDInfomanState(ms.dInfomanState);

      // Avance de la mini-FSM visual
      switch (configState) {
        case 0:
          if (ms.dInfoComState === 1) setConfigState(1);
          break;
        case 1:
          if (ms.dInfoComState === 0 || ms.dInfoComState === 2) setConfigState(2);
          break;
        case 2:
        default:
          break;
      }

      if (dosimacInfo.corral > 0) setIsConfigured(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, [tick, configState]);

  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setIsConfigured(false);
        pcomStopStateMachine();
      };
    }, [])
  );

  useEffect(() => {
    setConfigState(0);
  }, []);

  // Capturar los errores recibidos durante la configuración
  useEffect(() => {
    if (!sendVisible || !waitingSetting || sendHasError) return;

    if (stmError === 0) return;

    const mensajeError =
      errorList.find((error) => error.id === stmError)?.msg
      ?? "Error desconocido";

    console.log(
      "[DRSetup] Error recibido:",
      stmError,
      mensajeError
    );

    setSendHasError(true);
    setSendHasMsg(true);

    setSendMsg(
      `${t("ErrorConfiguracion")} (${stmError})\n\n${mensajeError}`
    );

    setWaitingSetting(false);

    pcomStopStateMachine();

  }, [stmError, sendVisible, waitingSetting, sendHasError, t]);

  const dohideDialog = () => setVisible(false);

  const dohideDialogTagCapture = () => {
    setTagVisible(false);
  };

  const dohideDialogSendConfiguration = (opcion: number = 0) => {
    if (
      !sendHasError &&
      opcion === 0 &&
      configState === 2 &&
      dInfoComState === 2
    ) return;

    setWaitingSetting(false);
    setSendVisible(false);
    setSendHasError(false);
    setSendHasMsg(false);
    setSendMsg('');
  };

  const openMenu = () => setVisibleMenu(true);
  const closeMenu = () => setVisibleMenu(false);

  const sendButtonClick = () => {
    // Validaciones básicas
    const corralNum = parseInt(corral);
    if (!Number.isSafeInteger(corralNum) || corralNum <= 0) {
      setSendHasMsg(true);
      setSendMsg(t('Corralnovalido'));
      setSendVisible(true);
      setSendHasError(true);
      setWaitingSetting(false);
      return;
    }

    if (globals.dispenserType > 2) {
      const devNum = parseInt(deviceNumber);
      if (!Number.isSafeInteger(devNum) || devNum <= 0 || devNum > 10) {
        setSendHasMsg(true);
        setSendMsg(t('Númeromáquinanovalido'));
        setSendVisible(true);
        setSendHasError(true);
        setWaitingSetting(false);
        return;
      }
    }

    // === REGLAS POR VERSIÓN: I vs G + swVersion ===
    // === REGLAS POR VERSIÓN: I / G / W + swVersion ===
    const intendedDeviceType =
      globals.dispenserType === 4
        ? 211
        : globals.dispenserType <= 2
          ? 200
          : 203;

    const isI = intendedDeviceType === 200;
    const isG = intendedDeviceType === 203;
    const isW = intendedDeviceType === 211;

    const sw = dosimacInfo.swVersion || 0;

    const allowUint32 =
      (isI && sw >= 155) ||
      ((isG || isW) && sw >= 134);
    console.log(
      `[DOSIMAC][UI] ${new Date().toISOString()} Enviar: ` +
      `sw=${sw}, intendedDeviceType=${intendedDeviceType} (I=${isI}, G=${isG}), ` +
      `allowUint32=${allowUint32}, corralIntroducido=${corralNum}`
    );

    // Rango permitido
    if (!allowUint32 && corralNum > 65000) {
      setSendHasMsg(true);
      setSendMsg(t("versionUint16"));
      setSendVisible(true);
      setSendHasError(true);
      setWaitingSetting(false);
      return;
    }
    if (allowUint32 && corralNum > 4000000000) {
      setSendHasMsg(true);
      setSendMsg(t("versionUint32"));
      setSendVisible(true);
      setSendHasError(true);
      setWaitingSetting(false);
      return;
    }

    // Preparar estructura a enviar
    dosimacSetup.ssid = sfarm.ssid || '';
    dosimacSetup.wifiPassword = sfarm.wifiPassword || '';
    dosimacSetup.serverIp = sfarm.serverIp || '';

    dosimacSetup.deviceType = intendedDeviceType;

    dosimacSetup.phase =
      globals.dispenserType === 4
        ? 0
        : globals.dispenserType <= 2
          ? 3
          : 2;

    dosimacSetup.deviceNumber = parseInt(deviceNumber) || 1;
    dosimacSetup.nfcTag = nfcTag || '';

    if (allowUint32) {
      dosimacSetup.corral = 0;
      (dosimacSetup as any).corral32 = corralNum;
    } else {
      dosimacSetup.corral = corralNum;
      (dosimacSetup as any).corral32 = 0;
    }


    // Reset UI y lanzar FSM de setup
    setWaitingSetting(true);
    setSendVisible(true);
    setSendHasError(false);
    setSendHasMsg(false);
    setSendMsg('');

    // Reset visual de conexión/configuración
    setConfigState(0);
    setDInfoComState(-1);
    setDInfomanState(0);

    // Iniciar ciclo de configuración
    pcomActiveSetupState();
  };

  return (
    <View style={styles.screen}>
      {/* Fondo degradado como en el resto de pantallas */}
      <GradientBackground />

      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.infoCard}>
          {/* CARD DE INFORMACIÓN (antes Banner amarillo/gris) */}
          <View style={styles.infoHeader}>
            <View style={styles.infoHeaderIcon}>
              <MaterialCommunityIcons name="cog-outline" size={24} color={PRIMARY} />
            </View>
            <Text style={styles.infoTitle}>{t("Informacion")}</Text>

            {/* Antes la card se ponía amarilla: ahora un chip ámbar */}
            {isConfigured && (
              <View style={styles.configuredChip}>
                <MaterialCommunityIcons name="check-circle-outline" size={14} color={WARM} />
                <Text style={styles.configuredChipText}>Configurado</Text>
              </View>
            )}
          </View>

          <InfoRow icon="barn" label="Instalación" value={String(sfarm?.name ?? '')} />
          <InfoRow icon="wifi" label="SSID" value={String(sfarm?.ssid ?? '')} />
          <InfoRow icon="server-network" label="IP servidor" value={String(sfarm?.serverIp ?? '')} />
          <InfoRow
            icon="bluetooth"
            label="Dosimac"
            value={String(route.params?.letrasEquipo ?? '')}
          />
          {isConfigured && (
            <Pressable
              onPress={() => setVisible(true)}
              style={({ pressed }) => [styles.showConfigButton, pressed && { opacity: 0.8 }]}
            >
              <MaterialCommunityIcons name="eye-outline" size={18} color={PRIMARY} />
              <Text style={styles.showConfigText}>show configuration</Text>
            </Pressable>
          )}

          {/* Dialog info equipo */}
          <Portal>
            <Dialog visible={visible} onDismiss={dohideDialog} style={{ maxHeight: 0.6 * Dimensions.get('window').height }}>
              <Dialog.Title style={{ color: 'black' }}>Información</Dialog.Title>
              <Dialog.ScrollArea>
                <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
                  <Text variant="bodyLarge">SSID: {dosimacInfo.ssid}</Text>
                  <Text variant="bodyLarge">SSID PSW: {'********'}</Text>
                  <Text variant="bodyLarge">IP servidor: {dosimacInfo.serverIp}</Text>
                  <Text variant="bodyLarge">IP equipo: {dosimacInfo.deviceIp}</Text>
                  <Text variant="bodyLarge">IP Gateway: {dosimacInfo.gateWay}</Text>
                  <Text variant="bodyLarge">Net mask: {dosimacInfo.subnetMask}</Text>
                  <Text variant="bodyLarge">Tipo de equipo: {dosimacInfo.deviceType}</Text>
                  <Text variant="bodyLarge">Número de Maquina: {dosimacInfo.deviceNumber}</Text>
                  <Text variant="bodyLarge">Número corral: {dosimacInfo.corral}</Text>
                  <Text variant="bodyLarge">Estado conexion: {dosimacInfo.connectionState}</Text>
                  <Text variant="bodyLarge">Estado equipo: {dosimacInfo.deviceState}</Text>
                  <Text variant="bodyLarge">Id animal: {dosimacInfo.idAnimal}</Text>
                  <Text variant="bodyLarge">Crotal: {dosimacInfo.crotal}</Text>
                  <Text variant="bodyLarge">Version SW: {dosimacInfo.swVersion}</Text>
                  <Text variant="bodyLarge">Version hW: {dosimacInfo.hwVersion}</Text>
                </ScrollView>
              </Dialog.ScrollArea>
              <Dialog.Actions>
                <Button onPress={dohideDialog}>{t("Aceptar")}</Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>

          {/* Dialog envío configuración */}
          <Portal>
            <Dialog
              visible={sendVisible}
              onDismiss={dohideDialogSendConfiguration}
              style={{ maxHeight: 0.6 * Dimensions.get('window').height }}
            >
              <Dialog.Title style={{ color: TITLE, alignSelf: 'center' }}>
                {t("EnvioConfiguracion")}
              </Dialog.Title>

              <Dialog.Content className="flex-col items-center ">
                <View
                  style={{
                    alignSelf: 'stretch',
                    backgroundColor: SOFT,
                    borderRadius: 14,
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      color: TITLE,
                      fontSize: 18,
                      fontWeight: '700',
                      textAlign: 'center',
                    }}
                  >
                    Dosimnac: {String(route.params?.letrasEquipo ?? '—')}
                  </Text>

                  <Text
                    style={{
                      color: TITLE,
                      fontSize: 18,
                      fontWeight: '600',
                      textAlign: 'center',
                      marginTop: 6,
                    }}
                  >
                    Corral: {corral.trim() || '—'}
                    {globals.dispenserType === 3
                      ? ` - Máquina: ${deviceNumber.trim() || '—'}`
                      : ''}
                  </Text>
                </View>
                {!sendHasError && (configState === 2 ? null : <ActivityIndicator animating color={PRIMARY} size="large" />)}
                <Text> </Text>

                {!sendHasError && (
                  <>
                    <Text
                      className={`text-center text-xl text-black ${configState === 2 ? (dInfoComState === 2 ? 'text-blue-600' : 'text-red-600') : 'text-back'
                        }`}
                    >
                      {configState === 0
                        ? t("InicioConfiguracion")
                        : configState === 1
                          ? t("ConfiguracionWifi")
                          : dInfoComState === 0
                            ? `${t("ErrorConfiguracion")} (${dInfomanState})`
                            : t("ConfiguracionServidor")}
                    </Text>

                    {configState === 2 && dInfoComState === 2 ? (
                      <Pressable
                        className="flex-row mt-8 w-auto h-12 rounded-lg bg-green-700 items-center justify-center"
                        onPress={() => {
                          dohideDialogSendConfiguration(1);
                          //pcomStopStateMachine();
                          navigation.navigate('DR-NEWUPDATE', { operacion: route.params.operacion });
                        }}
                      >
                        <Text className="text-center text-gray-100 text-lg px-14 font-semibold">{("Salir")}</Text>
                      </Pressable>
                    ) : (
                      configState === 2 &&
                      dInfoComState === 0 && (
                        <Text className="text-lg text-slate-700 mt-2">
                          {errorList.find((error) => error.id === dInfomanState)?.msg
                            ?? "Error desconocido"}
                        </Text>
                      )
                    )}
                  </>
                )}

                {sendHasMsg && <Text variant="bodyLarge">{sendMsg} </Text>}
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => dohideDialogSendConfiguration(0)}>{waitingSetting ? '' : 'Aceptar'}</Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>

          {/* Dialog captura tag */}
          <Portal>
            <Dialog visible={tagVisible} onDismiss={dohideDialogTagCapture} style={{ maxHeight: 0.6 * Dimensions.get('window').height }}>
              <Dialog.Title style={{ color: TITLE, alignSelf: 'center' }}>{t("CapturaTagCorral")}</Dialog.Title>
              <Dialog.Content>
                <ScrollView contentContainerStyle={{ paddingHorizontal: 24 }}>
                  <ActivityIndicator animating color={PRIMARY} size="large" />
                  <Text> </Text>
                  <Text style={{ alignSelf: 'center' }} variant="bodyLarge">
                    capturando ...
                  </Text>
                </ScrollView>
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={dohideDialogTagCapture}>{t("Aceptar")}</Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>
        </View>

        {/* Formulario */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Datos del corral</Text>

          {/* Tag */}
          <View style={styles.tagRow}>
            <View style={[styles.tagImageBox, hasTag && styles.tagImageBoxActive]}>
              <Image
                source={require('../../../assets/images/rfid2tb.png')}
                style={{ width: 60, height: 60, opacity: hasTag ? 1 : 0.25 }}
              />
            </View>

            <Menu
              visible={visibleMenu}
              onDismiss={closeMenu}
              anchor={
                <Pressable
                  style={({ pressed }) => [styles.boton2, pressed && { opacity: 0.8 }]}
                  onPress={openMenu}
                >
                  <MaterialCommunityIcons name="nfc-variant" size={20} color={PRIMARY} />
                  <Text style={styles.texto2}>{t("CorralTag")}</Text>
                </Pressable>
              }
              anchorPosition="top"
            >
              <Menu.Item
                onPress={() => {
                  setHasTag(true);
                  setTagVisible(true);
                  setVisibleMenu(false);
                }}
                title="Capturar tag"
                leadingIcon="content-copy"
              />
              <Divider />
              <Menu.Item
                onPress={() => {
                  setHasTag(false);
                  setNfcTag('');
                }}
                title="Borrar tag"
                leadingIcon="delete"
              />
            </Menu>
          </View>

          <TextInput
            style={styles.input}
            outlineStyle={styles.inputOutline}
            outlineColor={SOFT_BORDER}
            activeOutlineColor={PRIMARY}
            textColor={TITLE}
            left={<TextInput.Icon icon="home-outline" color={PRIMARY} />}
            keyboardType="number-pad"
            label={t("NumeroCorral")}
            mode="outlined"
            placeholder="Marcador corral"
            value={corral}
            onChangeText={setCorral}
          />

          {globals.dispenserType > 2 && (
            <TextInput
              style={styles.input}
              outlineStyle={styles.inputOutline}
              outlineColor={SOFT_BORDER}
              activeOutlineColor={PRIMARY}
              textColor={TITLE}
              left={<TextInput.Icon icon="numeric" color={PRIMARY} />}
              keyboardType="number-pad"
              label={t("NumeroMaquina")}
              mode="outlined"
              placeholder="Número de máquina"
              value={deviceNumber}
              onChangeText={setDeviceNumber}
            />
          )}
        </View>

        {/* Botones */}
        <View style={styles.buttonsBox}>
          <Pressable
            style={({ pressed }) => [styles.boton, pressed && { opacity: 0.85 }]}
            onPress={sendButtonClick}
          >
            <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
            <Text style={styles.texto}>{t("Enviar")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.boton, styles.botonSalir, pressed && { opacity: 0.85 }]}
            onPress={() => {
              // pcomStopStateMachine();
              navigation.navigate('DR-NEWUPDATE', { operacion: route.params.operacion });
            }}
          >
            <MaterialCommunityIcons name="logout" size={20} color="#B91C1C" />
            <Text style={[styles.texto, { color: '#B91C1C' }]}>{t("Salir")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PRIMARY },

  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },

  container: {
    paddingTop: 20,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Card de información ──
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#032A2E',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },

  infoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },

  infoHeaderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: SOFT,
    borderWidth: 1,
    borderColor: SOFT_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  infoTitle: { flex: 1, fontSize: 19, fontWeight: '700', color: TITLE },

  configuredChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: WARM_SOFT,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  configuredChipText: { fontSize: 12.5, fontWeight: '700', color: '#B45309' },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEF2F3',
  },

  infoRowIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: SOFT,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  infoRowLabel: { fontSize: 14, color: MUTED, width: 92 },

  infoRowValue: { flex: 1, fontSize: 15, fontWeight: '600', color: TITLE, textAlign: 'right' },

  showConfigButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: SOFT,
  },

  showConfigText: { fontSize: 15, fontWeight: '700', color: PRIMARY },

  // ── Card de datos del corral ──
  formCard: {
    marginTop: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 10,
    shadowColor: '#032A2E',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },

  formTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6E9EA3',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  tagRow: { flexDirection: 'row', gap: 14, justifyContent: 'space-between', alignItems: 'center' },

  tagImageBox: {
    width: 76,
    height: 76,
    borderRadius: 18,
    backgroundColor: '#F4F8F9',
    borderWidth: 1,
    borderColor: '#E3EAEC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tagImageBoxActive: { backgroundColor: SOFT, borderColor: PRIMARY },

  input: { marginTop: 4, backgroundColor: '#FFFFFF' },

  inputOutline: { borderRadius: 14 },

  // ── Botones ──
  buttonsBox: { marginTop: 26, gap: 14 },

  // Enviar
  boton: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: PRIMARY,
    borderRadius: 16,
    height: 54,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: PRIMARY_DARK,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },

  // Salir: blanco con texto rojo (menos agresivo que el rojo oscuro)
  botonSalir: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    shadowOpacity: 0.08,
    elevation: 1,
  },

  texto: { fontSize: 18, fontWeight: '700', color: 'white' },

  // Botón "corral tag": verde suave con texto verde
  boton2: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: SOFT,
    borderWidth: 1,
    borderColor: SOFT_BORDER,
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 34,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  texto2: { fontSize: 17, fontWeight: '700', color: PRIMARY },
})