import React, { useEffect } from 'react';
import {
   Pressable,
   StyleSheet,
   Text,
   View,
   ScrollView,
} from 'react-native';

import {
   Appbar,
   Button,
   useTheme,
   Portal,
   Dialog,
} from 'react-native-paper';

import { useTranslation } from 'react-i18next';
import {
   useFocusEffect,
   useNavigation,
} from '@react-navigation/native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { vgDoRegistration } from '../../../sharedTypes/gvarsDosimacRegistration';
import { farmStore } from '../../../stores/store';
import { globals } from '../../../sharedTypes/globlaVars';
import { useAuthStore } from '../../../stores/authStore';

export type RootStackParamList = {
   'DR-STARTSCAN': { operacion: number };
};

// ─── PALETA DE COLORES ────────────────────────────

const PRIMARY = '#0E7C86';
const WARM = '#E8930C';

// ─── COMPONENTE VISUAL DE LOS BOTONES ─────────────

type DosimacOptionProps = {
   title: string;
   subtitle: string;
   icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
   onPress: () => void;
};

const DosimacOption = ({
   title,
   subtitle,
   icon,
   onPress,
}: DosimacOptionProps) => (
   <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
         styles.cardShadow,
         pressed && styles.cardPressed,
      ]}
   >
      <View style={styles.card}>

         {/* Decoración del fondo */}
         <View
            pointerEvents="none"
            style={styles.cardCircleA}
         />

         <View
            pointerEvents="none"
            style={styles.cardCircleB}
         />

         {/* Icono del equipo */}
         <View style={styles.iconBadge}>
            <MaterialCommunityIcons
               name={icon}
               size={36}
               color={PRIMARY}
            />
         </View>

         {/* Título y subtítulo */}
         <View style={styles.cardText}>
            <Text style={styles.cardTitle}>
               {title}
            </Text>

            {/* Sin guion naranja: el subtítulo queda alineado a la izquierda con el título */}
            <View style={styles.subtitleRow}>
               <Text
                  style={styles.cardSubtitle}
                  numberOfLines={2}
               >
                  {subtitle}
               </Text>
            </View>
         </View>

         {/* Flecha de navegación */}
         <View style={styles.arrowCircle}>
            <MaterialCommunityIcons
               name="chevron-right"
               size={28}
               color="#FFFFFF"
            />
         </View>

      </View>
   </Pressable>
);

// ─── PANTALLA PRINCIPAL ───────────────────────────

export default function Drnewupdate() {
   const { t } = useTranslation();
   const navigation = useNavigation<any>();
   const theme = useTheme();

   const [visible, setVisibles] = React.useState(true);

   const token = useAuthStore((s) => s.token);
   const sfarm = farmStore((state) => state.farm);

   // ─── LÓGICA ORIGINAL DE IOS ───────────────────

   const inicializeVars = () => {
      vgDoRegistration.operationType = 0;
   };

   const goNextScreen = (value: number) => {
      vgDoRegistration.operationType = value;

      navigation.navigate('DR-STARTSCAN', {
         operacion: value,
      });
   };

   useEffect(() => {
      inicializeVars();
      setVisibles(true);
   }, []);

   useFocusEffect(
      React.useCallback(() => {
         setVisibles(true);

         return () => {
            setVisibles(false);
         };
      }, [])
   );

   // Navegación original de iOS.
   // No se sustituye por la versión de Android.

   const goToHome = () => {
      const drawerNavigation =
         navigation.getParent?.('RootDrawer');

      if (drawerNavigation?.navigate) {
         drawerNavigation.navigate('MainTabs', {
            screen: 'AltaDispositivosTab',
            params: {
               screen: 'AltaDispositivosHome',
            },
         });

         return;
      }

      navigation.navigate('MainTabs', {
         screen: 'AltaDispositivosTab',
         params: {
            screen: 'AltaDispositivosHome',
         },
      });
   };

   const dohideDialog = () => {
      setVisibles(false);
      goToHome();
   };

   // ─── INTERFAZ ─────────────────────────────────

   return (
      <View style={styles.safe}>

         {/* CABECERA */}

         <Appbar.Header style={styles.appbar}>
            <Appbar.BackAction
               color="#FFFFFF"
               onPress={goToHome}
            />

            <Appbar.Content
               title={String(t('common:DosimacRegistration'))}
               titleStyle={styles.appbarTitle}
            />
         </Appbar.Header>

         {sfarm ? (

            <ScrollView
               style={styles.scroll}
               contentContainerStyle={styles.screen}
               showsVerticalScrollIndicator={true}
            >
               <View style={styles.list}>

                  {/* Título de la sección */}

                  <Text style={styles.sectionTitle}>
                     {t('common:EligeTipoDosimac', {
                        defaultValue: 'Elige el tipo de equipo',
                     })}
                  </Text>

                  {/* DOSIMAC I */}

                  <DosimacOption
                     title={t('common:DosimacI')}
                     subtitle={t('common:NewDmMaternity')}
                     icon="baby-bottle-outline"
                     onPress={() => {
                        globals.dispenserType = 1;
                        goNextScreen(1);
                     }}
                  />

                  {/* DOSIMAC G */}

                  <DosimacOption
                     title={t('common:DosimacG')}
                     subtitle={t('common:NewDmGestation')}
                     icon="pig-variant-outline"
                     onPress={() => {
                        globals.dispenserType = 3;
                        goNextScreen(3);
                     }}
                  />

                  {/* DOSIMAC W */}

                  <DosimacOption
                     title="Dosimac-W"
                     subtitle="Nuevo Dosimac agua"
                     icon="water-outline"
                     onPress={() => {
                        globals.dispenserType = 4;
                        goNextScreen(4);
                     }}
                  />

               </View>
            </ScrollView>

         ) : (

            /* DIÁLOGO ORIGINAL DE IOS */

            <View>
               <Portal>
                  <Dialog
                     visible={visible}
                     onDismiss={dohideDialog}
                  >
                     <Dialog.Icon
                        icon="warning"
                        color="red"
                        size={60}
                     />

                     <Dialog.Title style={{ color: 'red' }}>
                        {t('common:Aviso')}
                     </Dialog.Title>

                     <Dialog.Content>
                        <Text
                           style={{
                              color: theme.colors.onSurface,
                           }}
                        >
                           {t('common:configuarIntalacion')}
                        </Text>
                     </Dialog.Content>

                     <Dialog.Actions>
                        <Button onPress={dohideDialog}>
                           {t('common:Aceptar')}
                        </Button>
                     </Dialog.Actions>
                  </Dialog>
               </Portal>
            </View>

         )}

      </View>
   );
}

// ─── ESTILOS ──────────────────────────────────────

const styles = StyleSheet.create({

   // Pantalla principal

   safe: {
      flex: 1,
      backgroundColor: '#F3F7F8',
   },

   // Cabecera

   appbar: {
      backgroundColor: PRIMARY,
      shadowOpacity: 0,
   },

   appbarTitle: {
      color: '#FFFFFF',
      fontWeight: '700',
   },

   // Scroll y distribución

   scroll: {
      flex: 1,
      backgroundColor: '#F3F7F8',
   },

   screen: {
      flexGrow: 1,
      backgroundColor: '#F3F7F8',
      paddingHorizontal: 16,
      paddingTop: 24,
      paddingBottom: 40,
      justifyContent: 'center',
   },

   list: {
      width: '94%',
      maxWidth: 520,
      alignSelf: 'center',
      gap: 34,
   },

   sectionTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#6B7280',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      textAlign: 'center',
      marginBottom: -4,
   },

   // Contenedor exterior.
   // Permite que la sombra se vea correctamente en iOS.

   cardShadow: {
      backgroundColor: PRIMARY,
      borderRadius: 26,

      shadowColor: PRIMARY,
      shadowOffset: {
         width: 0,
         height: 8,
      },
      shadowOpacity: 0.28,
      shadowRadius: 14,
   },

   // Contenido interior del botón

   card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: PRIMARY,

      borderRadius: 26,

      paddingVertical: 28,
      paddingLeft: 22,
      paddingRight: 20,

      overflow: 'hidden',
   },

   // Efecto al pulsar

   cardPressed: {
      opacity: 0.94,
      transform: [{ scale: 0.98 }],
   },

   // Círculos decorativos

   cardCircleA: {
      position: 'absolute',
      top: -50,
      right: -30,

      width: 170,
      height: 170,
      borderRadius: 85,

      backgroundColor: 'rgba(255,255,255,0.08)',
   },

   cardCircleB: {
      position: 'absolute',
      bottom: -60,
      right: 60,

      width: 110,
      height: 110,
      borderRadius: 55,

      backgroundColor: 'rgba(255,255,255,0.05)',
   },

   // Recuadro blanco del icono

   iconBadge: {
      width: 68,
      height: 68,
      borderRadius: 20,

      backgroundColor: '#FFFFFF',

      alignItems: 'center',
      justifyContent: 'center',
   },

   // Contenedor de textos

   cardText: {
      flex: 1,
      minWidth: 0,
      marginLeft: 18,
      marginRight: 12,
   },

   cardTitle: {
      fontSize: 26,
      fontWeight: '800',
      color: '#FFFFFF',
      letterSpacing: -0.3,
   },

   // Subtítulo

   subtitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
   },

   subtitleBar: {
      width: 14,
      height: 2,
      borderRadius: 2,

      backgroundColor: WARM,

      marginRight: 8,
   },

   cardSubtitle: {
      flexShrink: 1,
      fontSize: 15.5,
      fontWeight: '500',
      color: 'rgba(255,255,255,0.85)',
   },

   // Círculo de la flecha

   arrowCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,

      backgroundColor: 'rgba(255,255,255,0.16)',

      alignItems: 'center',
      justifyContent: 'center',
   },
});