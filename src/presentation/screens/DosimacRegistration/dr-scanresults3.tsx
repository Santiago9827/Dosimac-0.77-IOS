import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, Appbar, Text, Button, Portal, Dialog } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import * as ble from '../../../device/ble/bleLibrary';
import { BlePeripheral } from '../../../device/ble/bleLibrary';
import { SevenSegButton } from '../../components/shared/SevenSeg';

// ─── Estética: misma paleta y degradado que el resto de la app ───
const PRIMARY = '#0E7C86';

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

type Props = {
  navigation: any;
  route: { params?: { operacion?: number } };
};

/* =========================
   Helpers comunes (ASCII)
   ========================= */
const ASCII = (s: string) => s.split('').map(c => c.charCodeAt(0));

const bytesToAscii = (bytes: number[]) =>
  String.fromCharCode(...bytes.map(b => b & 0xff));

function includesSubsequence(hay: number[], needle: number[]) {
  outer: for (let i = 0; i <= hay.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if ((hay[i + j] & 0xff) !== (needle[j] & 0xff)) continue outer;
    }
    return true;
  }
  return false;
}

/* =========================================================
   Agujas según operación (1 = I, 3 = G) + fallback genérico
   ========================================================= */
function getNeedles(operacion?: number): string[] {
  const op = Number(operacion) || 0;

  if (op === 1) return ['DOSIMAC-I'];
  if (op === 3) return ['DOSIMAC-G'];
  if (op === 4) return ['DOSIMAC_W', 'DOSIMAC-W'];

  return ['DOSIMAC'];
}

/* ==========================================
   Recuperar los advBytes guardados por BLE
   ========================================== */
function getAdvBytes(d: BlePeripheral): number[] | null {
  const adv = (d as any).advBytes;
  return Array.isArray(adv) && adv.length ? adv : null;
}

/* ======================================================
   ¿Es nuestro equipo? (iOS) — robusto para I/G y genérico
   ====================================================== */
function isOursIOS(d: BlePeripheral, operacion?: number): boolean {
  const needles = getNeedles(operacion);

  // 1) Nombre/localName
  const n = (d.name || '').toUpperCase();

  if (n) {
    if (needles.some(x => n.includes(x))) return true;

    if (needles.length === 1 && needles[0] === 'DOSIMAC' && n.includes('DOSIMAC')) {
      return true;
    }
  }

  // 2) Advertising bytes
  const bytes = getAdvBytes(d);

  if (bytes) {
    const s = bytesToAscii(bytes).toUpperCase();

    if (needles.some(x => s.includes(x.toUpperCase()))) return true;

    if (needles.length === 1 && needles[0] === 'DOSIMAC') {
      const DOSIMAC_ASCII = ASCII('DOSIMAC');

      if (includesSubsequence(bytes, DOSIMAC_ASCII)) {
        return true;
      }
    }
  }

  return false;
}

/* ==========================================
   Etiqueta de botón
   ========================================== */
function isPrintableAscii(b: number) {
  const x = b & 0xff;
  return x >= 0x20 && x <= 0x7e;
}

function hex2(b: number) {
  return (b & 0xff).toString(16).padStart(2, '0');
}

function getDeviceLabel(d: BlePeripheral): string {
  const adv = getAdvBytes(d);

  if (adv && adv.length >= 4) {
    const tail4 = adv.slice(-4);

    if (tail4.every(isPrintableAscii)) {
      return tail4.map(b => String.fromCharCode(b)).join('');
    }

    const tail2 = adv.slice(-2);

    if (tail2.length === 2) {
      return tail2.map(hex2).join('');
    }
  }

  const n = (d.name || '').trim();

  if (n) return n.slice(-4);

  return (d.id || '').replace(/-/g, '').slice(-5);
}

export const DRScanResultsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();

  const [scanning, setScanning] = useState(true);
  const [hasDevices, setHasDevices] = useState(false);
  const [visible, setVisible] = useState(true);

  const operacion = route?.params?.operacion;

  // Nombre del tipo de equipo, solo para mostrarlo en la card
  const op = Number(operacion) || 0;
  const tipoEquipo =
    op === 1 ? 'DOSIMAC-I' : op === 3 ? 'DOSIMAC-G' : op === 4 ? 'DOSIMAC-W' : 'DOSIMAC';

  const dohideDialog = () => {
    setVisible(false);
    navigation.navigate('DR-NEWUPDATE');
  };

  useEffect(() => {
    let pantallaActiva = true;
    let escaneoFinalizado = false;

    let intervaloEscaneo: ReturnType<typeof setInterval> | null = null;
    let timeoutEscaneo: ReturnType<typeof setTimeout> | null = null;

    const finalizarEscaneo = async () => {
      if (escaneoFinalizado) return;

      escaneoFinalizado = true;

      if (intervaloEscaneo) {
        clearInterval(intervaloEscaneo);
        intervaloEscaneo = null;
      }

      if (timeoutEscaneo) {
        clearTimeout(timeoutEscaneo);
        timeoutEscaneo = null;
      }

      try {
        await ble.stopScanning();
      } catch (error) {
        console.log('Error parando escaneo:', error);
      }

      const dispositivosDosimac = ble.devices.filter(d =>
        isOursIOS(d, operacion)
      );

      dispositivosDosimac.forEach((d, i) => {
        const adv = getAdvBytes(d);

        console.log(`DOSIMAC encontrado ${i + 1}`);
        console.log('ID:', d.id, 'NAME:', d.name ?? 'null');
        console.log('advBytes length:', Array.isArray(adv) ? adv.length : 0);
      });

      console.log('Total devices BLE:', ble.devices.length);
      console.log('Total DOSIMAC filtrados:', dispositivosDosimac.length);

      if (!pantallaActiva) return;

      setHasDevices(dispositivosDosimac.length > 0);
      setScanning(false);
    };

    const iniciarEscaneo = async () => {
      try {
        setScanning(true);
        setHasDevices(false);
        setVisible(true);

        // Limpia escaneos/conexiones anteriores
        await ble.resetBleSession();

        // Arranca BLE y listener de discovery
        //ble.BleStart();
        ble.bleAddListener();

        // Empieza a escanear
        await ble.startScanning();

        // Cada 400ms miramos si ya apareció un DOSIMAC válido.
        // Si aparece, paramos antes para no esperar siempre todo el tiempo.
        intervaloEscaneo = setInterval(() => {
          const found = ble.devices.some(d =>
            isOursIOS(d, operacion)
          );

          if (found) {
            finalizarEscaneo();
          }
        }, 400);

        // Máximo tiempo de espera.
        timeoutEscaneo = setTimeout(() => {
          finalizarEscaneo();
        }, 6000);

      } catch (error) {
        console.log('Error iniciando escaneo:', error);

        if (!pantallaActiva) return;

        setHasDevices(false);
        setScanning(false);
      }
    };

    iniciarEscaneo();

    return () => {
      pantallaActiva = false;
      escaneoFinalizado = true;

      if (intervaloEscaneo) {
        clearInterval(intervaloEscaneo);
      }

      if (timeoutEscaneo) {
        clearTimeout(timeoutEscaneo);
      }

      try {
        ble.stopScanning();
      } catch { }

      ble.bleRemoveListener();
    };
  }, [operacion]);

  const RenderIsScanning = () => (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#FFFFFF" />

      <View>
        <Text style={styles.scanningText}>
          {t('common:SearchingDevices') ?? 'Buscando equipos...'}
        </Text>
      </View>
    </View>
  );

  const RenderDevicesNotFound = () => (
    <View style={{ alignItems: 'center', marginVertical: 60 }}>
      <Portal>
        <Dialog visible={visible} onDismiss={dohideDialog}>
          <Dialog.Icon icon="warning" color="red" size={60} />

          <Dialog.Title style={{ color: 'red' }}>
            {t('common:Aviso') ?? 'Aviso'}
          </Dialog.Title>

          <Dialog.Content>
            <Text variant="bodyLarge">
              {t('common:No_hay_dispositivos') ?? 'No hay dispositivos'}
            </Text>
          </Dialog.Content>

          <Dialog.Actions>
            <Button onPress={dohideDialog}>
              {t('common:Aceptar') ?? 'Aceptar'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );

  const irASetup = async (device: BlePeripheral) => {
    try {
      await ble.stopScanning();
      ble.bleRemoveListener();
    } catch (error) {
      console.log('Error limpiando antes de ir a DR-SETUP:', error);
    }

   navigation.navigate('DR-SETUP', {
  id: device.id,
  operacion,
  letrasEquipo: getDeviceLabel(device),
});
  };

  const renderDevice = (device: BlePeripheral) => {
    if (!isOursIOS(device, operacion)) return null;

    const label = getDeviceLabel(device);

    return (
      // Cada botón va dentro de la única card blanca, con separación entre ellos
      <View key={device.id} style={styles.deviceItem}>
        <SevenSegButton
          text={label}
          onPress={() => irASetup(device)}
          size={28}
          thickness={6}
          letterSpacing={18}
          containerPadding={14}
          borderRadius={22}
          backgroundColor="#006d75"
        />
      </View>
    );
  };

 return (
  <View style={styles.screen}>
    {/* Fondo degradado como en el resto de pantallas */}
    <GradientBackground />

    <Appbar.Header style={styles.appbar}>
      <Appbar.BackAction color="#FFFFFF" onPress={navigation.goBack} />
      <Appbar.Content
        title={t('common:DosimacList') ?? 'Lista DOSIMAC'}
        titleStyle={styles.appbarTitle}
      />
    </Appbar.Header>

    {scanning && <RenderIsScanning />}

    {!scanning &&
      (hasDevices ? (
        <ScrollView
          style={{ flex: 1, backgroundColor: 'transparent' }}
          contentContainerStyle={{
            paddingTop: 36,
            paddingHorizontal: 28,
            paddingBottom: 40,
          }}
          showsVerticalScrollIndicator={true}
        >
          {/* Una sola card blanca: tipo de equipo arriba (una vez) y todos los equipos debajo */}
          <View style={styles.deviceCard}>
            <View style={styles.deviceHeader}>
              <View style={styles.deviceIconBadge}>
                <MaterialCommunityIcons name="bluetooth" size={16} color={PRIMARY} />
              </View>
              <Text style={styles.deviceType}>{tipoEquipo}</Text>
            </View>

            {ble.devices.map(renderDevice)}
          </View>
        </ScrollView>
      ) : (
        <RenderDevicesNotFound />
      ))}
  </View>
);
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PRIMARY,
  },

  // Cabecera verde como en Alta Dosimac
  appbar: {
    backgroundColor: '#0A5F67',
    elevation: 0,
    shadowOpacity: 0,
  },

  appbarTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  scanningText: {
    fontFamily: 'Roboto-Light',
    fontSize: 20,
    color: '#FFFFFF',
    marginTop: 12,
  },

  // Card blanca con todos los equipos encontrados
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 14,
    paddingTop: 12,
    shadowColor: '#032A2E',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },

  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
    paddingHorizontal: 4,
  },

  deviceIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0F2F3',
    borderWidth: 1,
    borderColor: '#C4E2E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },

  deviceType: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0B4F56',
    letterSpacing: 1,
  },

  // Separación entre botones dentro de la card
  deviceItem: {
    marginTop: 10,
  },
});

export default DRScanResultsScreen;