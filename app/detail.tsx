import {
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

SplashScreen.preventAutoHideAsync();

export default function Detail() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const pokemonName = params.name as string;

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  interface PokemonDetails {
    id: number;
    name: string;
    sprites: {
      front_default: string;
      back_default: string;
      front_shiny: string;
      back_shiny: string;
    };
    types: Array<{
      type: { name: string };
    }>;
    stats: Array<{
      base_stat: number;
      stat: { name: string };
    }>;
    height: number;
    weight: number;
  }

  interface EvolutionChain {
    species: { name: string; url: string };
    evolves_to: EvolutionChain[];
  }

  const [pokemon, setPokemon] = useState<PokemonDetails | null>(null);
  const [evolutionChain, setEvolutionChain] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCaught, setIsCaught] = useState(false);
  const [showShiny, setShowShiny] = useState(false);
  const [showBack, setShowBack] = useState(false);

  // Animation refs for stats bars
  const statAnimations = useRef(
    Array.from({ length: 6 }, () => new Animated.Value(0)),
  ).current;

  // Sprite flip animation
  const flipAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  useEffect(() => {
    fetchPokemonDetails();
    checkIfCaught();
  }, [pokemonName]);

  useEffect(() => {
    if (pokemon) {
      animateStats();
    }
  }, [pokemon]);

  async function fetchPokemonDetails() {
    try {
      setLoading(true);
      // Fetch main pokemon data
      const response = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${pokemonName}`,
      );
      const data = await response.json();
      setPokemon(data);

      // Fetch species data for evolution chain
      const speciesResponse = await fetch(
        `https://pokeapi.co/api/v2/pokemon-species/${data.id}`,
      );
      const speciesData = await speciesResponse.json();

      // Fetch evolution chain
      const evolutionResponse = await fetch(speciesData.evolution_chain.url);
      const evolutionData = await evolutionResponse.json();

      // Parse evolution chain
      const chain = parseEvolutionChain(evolutionData.chain);
      setEvolutionChain(chain);
    } catch (error) {
      console.error("Error fetching pokemon details:", error);
    } finally {
      setLoading(false);
    }
  }

  function parseEvolutionChain(chain: EvolutionChain): string[] {
    const evolutions: string[] = [chain.species.name];

    let current = chain;
    while (current.evolves_to.length > 0) {
      current = current.evolves_to[0];
      evolutions.push(current.species.name);
    }

    return evolutions;
  }

  function animateStats() {
    const animations = statAnimations.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 1000,
        delay: index * 100,
        useNativeDriver: false,
      }),
    );
    Animated.stagger(100, animations).start();
  }

  async function checkIfCaught() {
    try {
      const caughtPokemon = await AsyncStorage.getItem("caughtPokemon");
      if (caughtPokemon) {
        const caught = JSON.parse(caughtPokemon);
        setIsCaught(caught.includes(pokemonName));
      }
    } catch (error) {
      console.error("Error checking caught status:", error);
    }
  }

  async function toggleCatch() {
    try {
      const caughtPokemon = await AsyncStorage.getItem("caughtPokemon");
      let caught: string[] = caughtPokemon ? JSON.parse(caughtPokemon) : [];

      if (isCaught) {
        caught = caught.filter((name) => name !== pokemonName);
      } else {
        caught.push(pokemonName);
      }

      await AsyncStorage.setItem("caughtPokemon", JSON.stringify(caught));
      setIsCaught(!isCaught);
    } catch (error) {
      console.error("Error toggling catch:", error);
    }
  }

  function toggleSprite(type: "shiny" | "back") {
    Animated.sequence([
      Animated.timing(flipAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(flipAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    if (type === "shiny") {
      setShowShiny(!showShiny);
    } else {
      setShowBack(!showBack);
    }
  }

  function colorByType(type: string): string {
    const colors: { [key: string]: string } = {
      fire: "#F08030",
      water: "#6890F0",
      grass: "#78C850",
      electric: "#F8D030",
      ice: "#98D8D8",
      fighting: "#C03028",
      poison: "#A040A0",
      ground: "#E0C068",
      flying: "#A890F0",
      psychic: "#F85888",
      bug: "#A8B820",
      rock: "#B8A038",
      ghost: "#705898",
      dragon: "#7038F8",
      dark: "#705848",
      steel: "#B8B8D0",
      fairy: "#EE99AC",
    };
    return colors[type] || "#CCCCCC";
  }

  if (!fontsLoaded) {
    return null;
  }

  if (loading || !pokemon) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#667eea" />
      </View>
    );
  }

  const spriteRotation = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const currentSprite = showShiny
    ? showBack
      ? pokemon.sprites.back_shiny
      : pokemon.sprites.front_shiny
    : showBack
      ? pokemon.sprites.back_default
      : pokemon.sprites.front_default;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Section */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <Text style={styles.title}>
            {pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}
          </Text>
          <Text style={styles.pokemonId}>
            #{String(pokemon.id).padStart(3, "0")}
          </Text>
        </View>

        {/* Sprite Section with Interactive Toggle */}
        <View style={styles.spriteCard}>
          <LinearGradient
            colors={[
              colorByType(pokemon.types[0].type.name),
              colorByType(pokemon.types[0].type.name) + "DD",
            ]}
            style={styles.spriteGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.spriteCardInner}>
              <Animated.View
                style={[
                  styles.spriteContainer,
                  { transform: [{ rotateY: spriteRotation }] },
                ]}
              >
                <Image source={{ uri: currentSprite }} style={styles.sprite} />
              </Animated.View>

              <View style={styles.spriteButtons}>
                <Pressable
                  onPress={() => toggleSprite("back")}
                  style={[styles.spriteButton, showBack && styles.activeButton]}
                >
                  <Text style={styles.spriteButtonText}>
                    {showBack ? "Back" : "Front"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => toggleSprite("shiny")}
                  style={[
                    styles.spriteButton,
                    showShiny && styles.activeButton,
                  ]}
                >
                  <Text style={styles.spriteButtonText}>
                    {showShiny ? "✨ Shiny" : "Normal"}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.typesContainer}>
                {pokemon.types.map((type, index) => (
                  <View
                    key={index}
                    style={[
                      styles.typeBadge,
                      { backgroundColor: colorByType(type.type.name) },
                    ]}
                  >
                    <Text style={styles.typeName}>{type.type.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Catch Button */}
        <Pressable onPress={toggleCatch} style={styles.catchButton}>
          <LinearGradient
            colors={isCaught ? ["#10b981", "#059669"] : ["#667eea", "#764ba2"]}
            style={styles.catchButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.catchButtonText}>
              {isCaught ? "✓ Caught!" : "⚡ Catch Pokemon"}
            </Text>
          </LinearGradient>
        </Pressable>

        {/* Basic Info */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Basic Info</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Height:</Text>
            <Text style={styles.infoValue}>{pokemon.height / 10} m</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Weight:</Text>
            <Text style={styles.infoValue}>{pokemon.weight / 10} kg</Text>
          </View>
        </View>

        {/* Stats Section with Animated Bars */}
        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Base Stats</Text>
          {pokemon.stats.map((stat, index) => {
            const maxStat = 255;
            const percentage = (stat.base_stat / maxStat) * 100;
            const animatedWidth = statAnimations[index].interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", `${percentage}%`],
            });

            return (
              <View key={index} style={styles.statRow}>
                <Text style={styles.statName}>
                  {stat.stat.name.toUpperCase()}
                </Text>
                <View style={styles.statBarContainer}>
                  <Animated.View
                    style={[
                      styles.statBar,
                      {
                        width: animatedWidth,
                        backgroundColor:
                          stat.base_stat > 100
                            ? "#4ade80"
                            : stat.base_stat > 50
                              ? "#fbbf24"
                              : "#f87171",
                      },
                    ]}
                  />
                </View>
                <Text style={styles.statValue}>{stat.base_stat}</Text>
              </View>
            );
          })}
        </View>

        {/* Evolution Chain */}
        {evolutionChain.length > 1 && (
          <View style={styles.evolutionCard}>
            <Text style={styles.sectionTitle}>Evolution Chain</Text>
            <View style={styles.evolutionChain}>
              {evolutionChain.map((evo, index) => (
                <View key={index} style={styles.evolutionItem}>
                  <Text style={styles.evolutionName}>
                    {evo.charAt(0).toUpperCase() + evo.slice(1)}
                  </Text>
                  {index < evolutionChain.length - 1 && (
                    <Text style={styles.evolutionArrow}>→</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContent: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 8,
  },
  backText: {
    color: "#1a1a1a",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 4,
    textTransform: "capitalize",
    fontFamily: "Poppins_700Bold",
  },
  pokemonId: {
    fontSize: 18,
    fontWeight: "600",
    color: "#6b7280",
    fontFamily: "Poppins_600SemiBold",
  },
  spriteCard: {
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  spriteGradient: {
    width: "100%",
  },
  spriteCardInner: {
    padding: 24,
    alignItems: "center",
  },
  spriteContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  sprite: {
    width: 200,
    height: 200,
  },
  spriteButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    marginBottom: 16,
  },
  spriteButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
  activeButton: {
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  spriteButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
  },
  typesContainer: {
    flexDirection: "row",
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  typeName: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
    textTransform: "uppercase",
    fontFamily: "Poppins_600SemiBold",
  },
  catchButton: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  catchButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  catchButtonText: {
    textAlign: "center",
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    fontFamily: "Poppins_700Bold",
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 16,
    fontFamily: "Poppins_700Bold",
  },
  infoRow: {
    flexDirection: "row",
    // justifyContent: "space-between",
    marginBottom: 8,
  },
  infoLabel: {
    color: "#6b7280",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
  },
  infoValue: {
    color: "#1a1a1a",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Poppins_600SemiBold",
  },
  statsCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  statName: {
    color: "#6b7280",
    fontSize: 12,
    fontWeight: "600",
    width: 80,
    fontFamily: "Poppins_600SemiBold",
  },
  statBarContainer: {
    flex: 1,
    height: 20,
    backgroundColor: "#f3f4f6",
    borderRadius: 10,
    marginHorizontal: 12,
    overflow: "hidden",
  },
  statBar: {
    height: "100%",
    borderRadius: 10,
  },
  statValue: {
    color: "#1a1a1a",
    fontSize: 14,
    fontWeight: "bold",
    width: 40,
    textAlign: "right",
    fontFamily: "Poppins_700Bold",
  },
  evolutionCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  evolutionChain: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    alignItems: "center",
  },
  evolutionItem: {
    flexDirection: "row",

    alignItems: "center",
  },
  evolutionName: {
    color: "#1a1a1a",
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    fontFamily: "Poppins_600SemiBold",
  },
  evolutionArrow: {
    color: "#6b7280",
    fontSize: 20,
    marginHorizontal: 8,
    fontFamily: "Poppins_400Regular",
  },
});
