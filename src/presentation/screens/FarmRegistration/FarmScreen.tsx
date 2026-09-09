
import { useFocusEffect } from '@react-navigation/native';
import React, { useRef, useState } from 'react';
import {
  View,
  Alert,
  ScrollView,
  Pressable,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Share,
  Modal,
} from 'react-native';
import { Appbar, TextInput } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { GetFarmDataById, InsertFarmData, UpdateFarmData, deleteFarmById } from '../../../FarmDB/farmsDB';
import { farmFacility } from '../../../sharedTypes/farmInterface';
import { vglobal } from '../../../sharedTypes/globlaVars';
import { farmStore } from '../../../stores/store';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { IonIcon } from '../../components/shared/IonIcon';
import { guardarBaseUrlDesdeServerIp, validarInstalacionActiva } from "../../../stores/ipConfig";
import { sincronizarSesionInstalacion } from './sincronizarSesionInstalacion';
import QRCode from 'react-native-qrcode-svg';

export const FarmScreen = ({ navigation, route }) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [province, setProvince] = useState('');
  const [ssid, setSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [userName, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [serverIp, setServerIp] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [qrVisible, setQrVisible] = useState(false);
  const [qrData, setQrData] = useState('');
  const [qrInstallationName, setQrInstallationName] = useState('');

  const sfarm = farmStore((state) => state.farm);
  const UseSetNewFarm = farmStore((state) => state.UseSetNewFarm);
  const UsesetFarmDataChange = farmStore((state) => state.UsesetFarmDataChange);
  const UseresetFarm = farmStore((state) => state.resetFarm);

  const [flatTextSecureEntry, setFlatTextSecurityEntry] = useState(true);
  const [UserSecureEntry, setUserSecurityEntry] = useState(true);

  let farmData2: farmFacility;
  const { t } = useTranslation();

  const fetchFarmData = async (id: number) => {
    const farmData: farmFacility = await GetFarmDataById(id);
    setfarmdata(farmData);
  };

  const compartirInstalacion = async () => {
    try {
    const datosInstalacion: string[] = [
  `📍 ${t('compartir.tituloDosimac')}`,
  '',
];

      if (name.trim()) {
      datosInstalacion.push(`🏠 ${t('compartir.nombre')}: ${name.trim()}`);

      }

      if (location.trim()) {
       datosInstalacion.push(`🌍 ${t('compartir.localidad')}: ${location.trim()}`);

      }

      if (province.trim()) {
datosInstalacion.push(`📌 ${t('compartir.provincia')}: ${province.trim()}`);
      }

      if (serverIp.trim()) {
       datosInstalacion.push(`🌐 ${t('compartir.direccionIpServidor')}: ${serverIp.trim()}`);
      }

      if (userName.trim()) {
      datosInstalacion.push(`👤 ${t('compartir.usuario')}: ${userName.trim()}`);
      }

      if (password.trim()) {
       datosInstalacion.push(`🔑 ${t('compartir.contrasena')}: ${password.trim()}`);
      }

      if (ssid.trim()) {
      datosInstalacion.push(`📶 ${t('compartir.redWifi')}: ${ssid.trim()}`);
      }

      if (wifiPassword.trim()) {
       datosInstalacion.push(`🔒 ${t('compartir.contrasenaWifi')}: ${wifiPassword.trim()}`);
      }

      const hayDatos =
        name.trim() ||
        location.trim() ||
        province.trim() ||
        serverIp.trim() ||
        userName.trim() ||
        password.trim() ||
        ssid.trim() ||
        wifiPassword.trim();

      if (!hayDatos) {
        Alert.alert(
          t('sinDatosTitulo'),
          t('sinDatosMensaje')
        );
        return;
      }

      const textoInstalacion = datosInstalacion.join('\n');

      await Share.share({
        title: `${t('compartir.tituloShare')} - ${name.trim() || t('compartir.sinNombre')}`,
        message: textoInstalacion,
      });
    } catch (error: any) {
      console.log('Error al compartir la instalación:', error);

      Alert.alert(
        t('noCompartirTitulo'),
        error?.message ||
        t('noCompartirMensaje'),
      );
    }
  };

  const abrirCodigoQR = () => {
    const datosQR = {
      type: 'DOSIMAC_INSTALLATION',
      version: 1,
      data: {
        name: name.trim(),
        location: location.trim(),
        province: province.trim(),
        serverIp: serverIp.trim(),
        userName: userName.trim(),
        password: password.trim(),
        ssid: ssid.trim(),
        wifiPassword: wifiPassword.trim(),
      },
    };

    const hayDatos =
      name.trim() ||
      location.trim() ||
      province.trim() ||
      serverIp.trim() ||
      userName.trim() ||
      password.trim() ||
      ssid.trim() ||
      wifiPassword.trim();

    if (!hayDatos) {
      Alert.alert(
        t('qr.sinDatosTitulo'),
        t('qr.sinDatosMensaje')
      );
      return;
    }

    setQrData(`DOSIMAC_INSTALLATION::${JSON.stringify(datosQR)}`);
    setQrInstallationName(name.trim() || t('qr.instalacionDosimac'));
    setQrVisible(true);
  };

  const setfarmdata = (farmData: farmFacility) => {
    setName(farmData.name);
    setLocation(farmData.location);
    setProvince(farmData.province);
    setSsid(farmData.ssid);
    setWifiPassword(farmData.wifiPassword);
    setUsername(farmData.userName);
    setPassword(farmData.password);
    setServerIp(farmData.serverIp);
  };

  const fillFarmData2 = () => {
    farmData2 = {
      name,
      location,
      province,
      userName,
      password,
      ssid,
      wifiPassword,
      serverIp,
      id: route.params.id,
    };
  };

  const Inicilizefarmdata = () => {
    setName('');
    setLocation('');
    setProvince('');
    setSsid('');
    setWifiPassword('');
    setUsername('');
    setPassword('');
    setServerIp('');
  };

  const cargarInstalacionImportada = (importedFarm: any) => {
    setName(importedFarm.name ?? '');
    setLocation(importedFarm.location ?? '');
    setProvince(importedFarm.province ?? '');
    setServerIp(importedFarm.serverIp ?? '');
    setUsername(importedFarm.userName ?? '');
    setPassword(importedFarm.password ?? '');
    setSsid(importedFarm.ssid ?? '');
    setWifiPassword(importedFarm.wifiPassword ?? '');
  };

  useFocusEffect(
    React.useCallback(() => {
      if (route.params.isNewFarm) {
        if (route.params.importedFarm) {
          cargarInstalacionImportada(route.params.importedFarm);
        } else {
          Inicilizefarmdata();
        }
      } else {
        fetchFarmData(route.params.id);
      }

      return () => { };
    }, [
      route.params?.id,
      route.params?.isNewFarm,
      route.params?.importedFarm,
    ])
  );

  const volverConAviso = (titulo: string, mensaje: string) => {
    Alert.alert(
      titulo,
      mensaje,
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ],
      { cancelable: false }
    );
  };

  const submitData = async () => {
    const serverIpLimpia = serverIp.trim();
    const usernameLimpio = userName.trim();
    const passwordLimpia = password.trim();

    const tieneUsername = !!usernameLimpio;
    const tienePassword = !!passwordLimpia;

    if (!serverIpLimpia) {
      Alert.alert(
        t("ipNoConfiguradaTitulo"),
        t("ipNoConfiguradaMensaje"),
      );
      return;
    }

    if (tieneUsername !== tienePassword) {
      Alert.alert(
        t("datosIncompletosTitulo"),
        t("datosIncompletosMensaje"),
      );
      return;
    }

    try {
      setGuardando(true);
      /**
       * 1. Guardamos la IP activa para que la usen los endpoints.
       */
      console.log("========== DEBUG GUARDAR INSTALACION ==========");
      console.log("serverIp escrito:", serverIp);
      console.log("serverIpLimpia:", serverIpLimpia);
      console.log("usernameLimpio:", usernameLimpio);
      console.log("tienePassword:", !!passwordLimpia);

      const baseUrlGuardada = await guardarBaseUrlDesdeServerIp(serverIpLimpia);

      console.log("baseUrlGuardada después de guardar:", baseUrlGuardada);

      /**
       * 2. Comprobamos si la instalación responde.
       * Si no responde, NO bloqueamos el guardado.
       */
      const disponibilidad = await validarInstalacionActiva();

      console.log("resultado validarInstalacionActiva:", disponibilidad);
      console.log("==============================================");

      const farmDataGuardar: farmFacility = {
        name,
        location,
        province,
        userName: usernameLimpio,
        password: passwordLimpia,
        ssid,
        wifiPassword,
        serverIp: serverIpLimpia,
        id: route.params.id,
      };

      /**
   * 3. Guardamos la instalación en la base local.
   * Importante: si es nueva, guardamos el ID real que devuelve InsertFarmData.
   */
      let idInstalacionGuardada = Number(route.params.id);

      if (route.params.isNewFarm) {
        const newId = await InsertFarmData(farmDataGuardar);
        const newIdNumero = Number(newId);

        console.log("Instalación nueva guardada con ID:", newId);

        if (Number.isFinite(newIdNumero) && newIdNumero > 0) {
          idInstalacionGuardada = newIdNumero;
          UseSetNewFarm(idInstalacionGuardada);
        } else {
          console.log("No se pudo seleccionar automáticamente la instalación. ID recibido:", newId);
        }
      } else {
        await UpdateFarmData(farmDataGuardar);
        idInstalacionGuardada = Number(route.params.id);

        if (Number.isFinite(idInstalacionGuardada) && idInstalacionGuardada > 0) {
          UseSetNewFarm(idInstalacionGuardada);
        }
      }

      UsesetFarmDataChange();

      /**
       * 4. Si no hay conexión, dejamos la instalación guardada,
       * pero no intentamos login.
       */
      if (!disponibilidad.ok) {
        Alert.alert(
          t("guardadaSinConexionTitulo"),
          disponibilidad.mensaje ||
          t("guardadaSinConexionMensaje"),
        );

        navigation.goBack();
        return;
      }

      /**
       * 5. Si la instalación responde, sincronizamos sesión:
       * IP + login/token si tiene Username y Clave.
       */
      const resultadoSesion = await sincronizarSesionInstalacion(farmDataGuardar);

      if (!resultadoSesion.ok) {
        Alert.alert(
          t("guardadaConAvisoTitulo"),
          resultadoSesion.mensaje ||
          t("guardadaConAvisoMensaje"),
        );

        navigation.goBack();
        return;
      }

      if (resultadoSesion.tipo === "sin_login") {
        Alert.alert(
          t("guardadaTitulo"),
          t("guardadaSinLoginMensaje"),
        );

        navigation.goBack();
        return;
      }

      Alert.alert(
        t("guardadaTitulo"),
        t("guardadaConSesionMensaje"),
      );

      navigation.goBack();
    } catch (error: any) {
      Alert.alert(
        t("errorTitulo"),
        error?.message || t("noGuardarMensaje"),
      );
    } finally {
      setGuardando(false);
    }
  };

  const deleteFarm = async () => {
    vglobal.coinciden = false;
    if (route.params.isNewFarm) {
      Alert.alert(t("NoSePuedeBorrarGranja"), "");
    } else {
      await deleteFarmById(route.params.id);
      if (route.params.id === route.params.SetectedValue) {
        UseresetFarm();
      }
      navigation.goBack();
    }
  };

  // ====== SCROLL & KEYBOARD ======
  const scrollRef = useRef<ScrollView>(null);

  // Ajusta este offset según tu header/toolbar real.
  // 64 suele ir bien (header ~56 + status bar).
  const KEYBOARD_OFFSET_IOS = 64;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      {/* Appbar FUERA del ScrollView */}
      <Appbar.Header elevated>
        <Appbar.BackAction onPress={navigation.goBack} />

        <Appbar.Content title={t('common:DetallesInstalacion')} />

        <Appbar.Action
          icon={(props) => (
            <MaterialCommunityIcons
              name="qrcode"
              size={props.size}
              color={props.color}
            />
          )}
          onPress={abrirCodigoQR}
        />

        <Appbar.Action
          icon={(props) => (
            <MaterialCommunityIcons
              name="share-variant-outline"
              size={props.size}
              color={props.color}
            />
          )}
          onPress={compartirInstalacion}
        />

        <Appbar.Action
          icon={(props) => (
            <MaterialCommunityIcons
              name="delete"
              size={props.size}
              color={props.color}
            />
          )}
          onPress={() => {
            Alert.alert(
              t('BorrarGranja'),
              t('Deseaborrarlagranja'),
              [
                {
                  text: t('Cancelar'),
                  style: 'cancel',
                },
                {
                  text: 'OK',
                  style: 'destructive',
                  onPress: () => deleteFarm(),
                },
              ],
              { cancelable: true }
            );
          }}
        />
      </Appbar.Header>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        keyboardVerticalOffset={Platform.OS === 'ios' ? KEYBOARD_OFFSET_IOS : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          nestedScrollEnabled
          overScrollMode="always"
          showsVerticalScrollIndicator
          contentInsetAdjustmentBehavior="always"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 140 }}
        >
          <View style={{ marginTop: 20, gap: 10, marginHorizontal: 10, paddingHorizontal: 10 }}>
            <TextInput
              label={t("NombreGranja")}
              mode="outlined"
              placeholder={t('nombreGranja')}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              label={t("Localidad")}
              mode="outlined"
              placeholder={t('Localidad')}
              value={location}
              onChangeText={setLocation}
            />

            <TextInput
              label={t("Provincia")}
              mode="outlined"
              placeholder={t('Provincia')}
              value={province}
              onChangeText={setProvince}
            />

            <TextInput
              keyboardType="default"
              label={t("Server")}
              mode="outlined"
              placeholder={t('Server')}
              value={serverIp}
              onChangeText={setServerIp}
            />

            <TextInput
              label={t("username")}
              mode="outlined"
              placeholder={t("username")}
              value={userName}
              onChangeText={setUsername}
            />

            <TextInput
              label={t("password")}
              mode="outlined"
              placeholder={t("password")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={UserSecureEntry}
              right={
                <TextInput.Icon
                  icon={() => (
                    <IonIcon
                      name={UserSecureEntry ? 'eye-outline' : 'eye-off-outline'}
                      size={24}
                      color="black"
                    />
                  )}
                  onPress={() => setUserSecurityEntry(!UserSecureEntry)}
                  forceTextInputFocus={false}
                />
              }
            />

            <TextInput
              label={t("NombreWifi")}
              mode="outlined"
              placeholder={t("NombreWifi")}
              value={ssid}
              onChangeText={setSsid}
            />

            <TextInput
              label={t("PasswordWifi")}
              mode="outlined"
              placeholder={t("PasswordWifi")}
              value={wifiPassword}
              onChangeText={setWifiPassword}
              secureTextEntry={flatTextSecureEntry}
              right={
                <TextInput.Icon
                  icon={() => (
                    <IonIcon
                      name={flatTextSecureEntry ? 'eye-outline' : 'eye-off-outline'}
                      size={24}
                      color="black"
                    />
                  )}
                  onPress={() => setFlatTextSecurityEntry(!flatTextSecureEntry)}
                  forceTextInputFocus={false}
                />
              }
            />

            <Pressable
              android_ripple={{ color: 'blue' }}
              style={[
                styles.boton,
                guardando && { backgroundColor: "#94A3B8" },
              ]}
              disabled={guardando}
              onPress={submitData}
            >
              <Text style={styles.texto}>
                {guardando ? t('saving') : t('Guardar')}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={qrVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setQrVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.qrModalCard}>
            <View style={styles.qrIconBox}>
              <MaterialCommunityIcons
                name="qrcode"
                size={42}
                color="#0F766E"
              />
            </View>

            <Text style={styles.qrModalTitle}>
              {t('qr.titulo')}
            </Text>

            <Text style={styles.qrInstallationName}>
              {qrInstallationName}
            </Text>

            <View style={styles.qrBox}>
              {qrData ? (
                <QRCode
                  value={qrData}
                  size={240}
                />
              ) : null}
            </View>

            <Text style={styles.qrWarning}>
              {t('qr.aviso')}
            </Text>

            <Pressable
              style={styles.qrCloseButton}
              onPress={() => setQrVisible(false)}
            >
              <Text style={styles.qrCloseButtonText}>
                {t('cerrar')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>

  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 20,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  boton: {
    backgroundColor: 'green',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    marginTop: 10,
    width: '100%',
    alignItems: 'center',
  },
  texto: {
    fontSize: 20,
    color: 'white',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  qrModalCard: {
    width: '100%',
    maxWidth: 370,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  qrIconBox: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  qrModalTitle: {
    color: '#0F172A',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },

  qrInstallationName: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },

  qrBox: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },

  qrWarning: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 21,
  },

  qrCloseButton: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  qrCloseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
});
