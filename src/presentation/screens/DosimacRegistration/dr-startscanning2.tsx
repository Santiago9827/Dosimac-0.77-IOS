import React, { useEffect, useRef } from 'react';

import {
   View,
   Pressable,
   useWindowDimensions,
   StyleSheet,
   Animated,
   Easing,
} from 'react-native';

import { Appbar, Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// ─── PALETA DE COLORES ────────────────────────────

const PRIMARY = '#0E7C86';
const PRIMARY_DARK = '#0A5F67';
const PRIMARY_SOFT = '#E0F2F3';
const WARM = '#E8930C';

// ─── ANIMACIÓN DE LAS ONDAS DEL RADAR ──────────────

const PulseRing = ({
   size,
   delay,
}: {
   size: number;
   delay: number;
}) => {
   const anim = useRef(new Animated.Value(0)).current;

   useEffect(() => {
      const loop = Animated.loop(
         Animated.sequence([
            Animated.delay(delay),

            Animated.timing(anim, {
               toValue: 1,
               duration: 2400,
               easing: Easing.out(Easing.ease),
               useNativeDriver: true,
               isInteraction: false,
            }),

            Animated.timing(anim, {
               toValue: 0,
               duration: 0,
               useNativeDriver: true,
               isInteraction: false,
            }),
         ])
      );

      loop.start();

      return () => {
         loop.stop();
      };
   }, [anim, delay]);

   return (
      <Animated.View
         pointerEvents="none"
         style={[
            styles.ring,
            {
               width: size,
               height: size,
               borderRadius: size / 2,

               opacity: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.35, 0],
               }),

               transform: [
                  {
                     scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.55],
                     }),
                  },
               ],
            },
         ]}
      />
   );
};

// ─── PANTALLA PRINCIPAL ───────────────────────────

export const DRstartscanningScreen = ({
   navigation,
   route,
}) => {
   const { t } = useTranslation();
   const { width } = useWindowDimensions();

   // ─── TAMAÑOS ADAPTATIVOS ───────────────────────

   const clamp = (
      n: number,
      min: number,
      max: number
   ) => Math.min(Math.max(n, min), max);

   const btnSize = clamp(width * 0.5, 170, 230);

   const iconSize = Math.round(btnSize * 0.26);
   const fontSize = Math.round(btnSize * 0.11);

   // ─── ANIMACIÓN AL PULSAR ──────────────────────

   const press = useRef(new Animated.Value(1)).current;

   const animarPulsacion = (toValue: number) => {
      Animated.spring(press, {
         toValue,
         useNativeDriver: true,
         speed: 40,
         bounciness: 6,
      }).start();
   };

   useEffect(() => {
      return () => {
         press.stopAnimation();
      };
   }, [press]);

   // ─── INTERFAZ ─────────────────────────────────

   return (
      <View style={styles.page}>

         {/* CABECERA */}

         <Appbar.Header style={styles.appbar}>
            <Appbar.BackAction
               color="#FFFFFF"
               onPress={navigation.goBack}
            />

            <Appbar.Content
               title={t('common:StartScan')}
               titleStyle={styles.appbarTitle}
            />
         </Appbar.Header>

         <View style={styles.body}>

            {/* ─── TARJETA DE INSTRUCCIONES ──────── */}

            <View style={styles.cardShadow}>
               <View style={styles.card}>

                  {/* Línea lateral decorativa */}

                  <View
                     pointerEvents="none"
                     style={styles.cardStripe}
                  />

                  {/* Icono informativo */}

                  <View style={styles.cardIcon}>
                     <MaterialCommunityIcons
                        name="information-outline"
                        size={24}
                        color={PRIMARY}
                     />
                  </View>

                  {/* Texto original de iOS */}

                  <Text style={styles.cardText}>
                     {t('TestoPresioneAlta')}
                  </Text>

               </View>
            </View>

            {/* ─── BOTÓN DE BÚSQUEDA ────────────── */}

            <View style={styles.buttonArea}>

               <View
                  style={[
                     styles.buttonWrapper,
                     {
                        width: btnSize * 1.6,
                        height: btnSize * 1.6,
                     },
                  ]}
               >

                  {/* Ondas animadas del radar */}

                  <PulseRing size={btnSize} delay={0} />
                  <PulseRing size={btnSize} delay={800} />
                  <PulseRing size={btnSize} delay={1600} />

                  {/* Contenedor exterior con sombra */}

                  <Animated.View
                     style={[
                        styles.circleShadow,
                        {
                           width: btnSize,
                           height: btnSize,
                           borderRadius: btnSize / 2,

                           transform: [
                              { scale: press },
                           ],
                        },
                     ]}
                  >

                     <Pressable
                        accessibilityRole="button"
                        onPressIn={() =>
                           animarPulsacion(0.94)
                        }
                        onPressOut={() =>
                           animarPulsacion(1)
                        }

                        // Navegación original de iOS
                        onPress={() =>
                           navigation.navigate(
                              'DR-SCANRESULTS',
                              {
                                 operacion:
                                    route.params.operacion,
                              }
                           )
                        }

                        style={[
                           styles.circle,
                           {
                              width: btnSize,
                              height: btnSize,
                              borderRadius: btnSize / 2,
                           },
                        ]}
                     >

                        {/* Anillo interior */}

                        <View
                           pointerEvents="none"
                           style={[
                              styles.innerRing,
                              {
                                 width: btnSize - 22,
                                 height: btnSize - 22,
                                 borderRadius:
                                    (btnSize - 22) / 2,
                              },
                           ]}
                        />

                        {/* Brillo superior */}

                        <View
                           pointerEvents="none"
                           style={[
                              styles.shine,
                              {
                                 width: btnSize * 0.9,
                                 height: btnSize * 0.9,
                                 borderRadius:
                                    btnSize * 0.45,
                                 top: -btnSize * 0.45,
                              },
                           ]}
                        />

                        {/* Icono de radar */}

                        <MaterialCommunityIcons
                           name="radar"
                           size={iconSize}
                           color="#FFFFFF"
                        />

                        {/* Texto del botón */}

                        <Text
                           style={[
                              styles.circleText,
                              { fontSize },
                           ]}
                        >
                           {t('PressToScan')}
                        </Text>

                        {/* Detalle naranja */}

                        <View style={styles.circleAccent} />

                     </Pressable>

                  </Animated.View>

               </View>

            </View>

         </View>

      </View>
   );
};

// ─── ESTILOS ──────────────────────────────────────

const styles = StyleSheet.create({

   // ─── PANTALLA ─────────────────────────────────

   page: {
      flex: 1,
      backgroundColor: '#F3F7F8',
   },

   // ─── CABECERA ─────────────────────────────────

   appbar: {
      backgroundColor: PRIMARY,
      shadowOpacity: 0,
   },

   appbarTitle: {
      color: '#FFFFFF',
      fontWeight: '700',
   },

   // ─── CONTENIDO PRINCIPAL ──────────────────────

   body: {
      flex: 1,
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: 24,
   },

   // ─── SOMBRA EXTERIOR DE LA TARJETA ─────────────

   cardShadow: {
      width: '92%',
      maxWidth: 560,
      alignSelf: 'center',

      backgroundColor: '#FFFFFF',
      borderRadius: 20,

      shadowColor: '#000000',
      shadowOpacity: 0.06,
      shadowRadius: 14,
      shadowOffset: {
         width: 0,
         height: 6,
      },
   },

   // ─── TARJETA DE INSTRUCCIONES ──────────────────

   card: {
      flexDirection: 'row',
      alignItems: 'center',

      backgroundColor: '#FFFFFF',
      borderRadius: 20,

      paddingVertical: 16,
      paddingLeft: 20,
      paddingRight: 18,

      borderWidth: 1,
      borderColor: '#E5E7EB',

      overflow: 'hidden',
   },

   cardStripe: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,

      width: 5,
      backgroundColor: PRIMARY,
   },

   cardIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,

      backgroundColor: PRIMARY_SOFT,

      alignItems: 'center',
      justifyContent: 'center',

      marginRight: 14,
   },

   cardText: {
      flex: 1,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '500',
      color: '#374151',
   },

   // ─── ZONA DEL BOTÓN ───────────────────────────

   buttonArea: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 40,
   },

   buttonWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
   },

   // ─── ONDAS DEL RADAR ──────────────────────────

   ring: {
      position: 'absolute',
      backgroundColor: PRIMARY,
   },

   // ─── SOMBRA EXTERIOR DEL BOTÓN ─────────────────

   circleShadow: {
      backgroundColor: PRIMARY,

      shadowColor: PRIMARY_DARK,
      shadowOpacity: 0.35,
      shadowRadius: 20,

      shadowOffset: {
         width: 0,
         height: 12,
      },
   },

   // ─── BOTÓN CIRCULAR ───────────────────────────

   circle: {
      backgroundColor: PRIMARY,

      alignItems: 'center',
      justifyContent: 'center',

      overflow: 'hidden',
   },

   // ─── ANILLO INTERIOR ──────────────────────────

   innerRing: {
      position: 'absolute',

      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.18)',
   },

   // ─── BRILLO SUPERIOR ──────────────────────────

   shine: {
      position: 'absolute',
      backgroundColor: 'rgba(255,255,255,0.08)',
   },

   // ─── TEXTO DEL BOTÓN ──────────────────────────

   circleText: {
      color: '#FFFFFF',
      fontWeight: '800',

      marginTop: 8,
      letterSpacing: 0.5,

      textAlign: 'center',
      paddingHorizontal: 18,
   },

   // ─── DETALLE NARANJA ──────────────────────────

   circleAccent: {
      width: 22,
      height: 3,
      borderRadius: 2,

      backgroundColor: WARM,

      marginTop: 8,
   },
});