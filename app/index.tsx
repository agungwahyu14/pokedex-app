import {
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

SplashScreen.preventAutoHideAsync();

export default function Index() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  interface Pokemon {
    name: string;
    image: string;
    imageBack: string;
    types: PokemonType[];
    id: number;
  }

  interface PokemonType {
    slot: number;
    type: {
      name: string;
      url: string;
    };
  }

  const [pokemonData, setPokemonData] = useState<Pokemon[]>([]);
  const [allPokemon, setAllPokemon] = useState<Pokemon[]>([]);
  const [loadedIds, setLoadedIds] = useState<Set<number>>(new Set());
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const LIMIT = 20;

  const pokemonTypes = [
    "all",
    "fire",
    "water",
    "grass",
    "electric",
    "ice",
    "fighting",
    "poison",
    "ground",
    "flying",
    "psychic",
    "bug",
    "rock",
    "ghost",
    "dragon",
    "dark",
    "steel",
    "fairy",
  ];

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  useEffect(() => {
    if (allPokemon.length === 0) {
      fetchPokemonData(0);
    }
  }, []);

  useEffect(() => {
    let filtered = allPokemon;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (pokemon) =>
          pokemon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          pokemon.id.toString().includes(searchQuery),
      );
    }

    // Filter by type
    if (selectedType && selectedType !== "all") {
      filtered = filtered.filter((pokemon) =>
        pokemon.types.some((type) => type.type.name === selectedType),
      );
    }

    setPokemonData(filtered);
  }, [searchQuery, allPokemon, selectedType]);

  async function fetchPokemonData(currentOffset: number) {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      console.log(`Fetching Pokemon from offset ${currentOffset}...`);
      const response = await fetch(
        `https://pokeapi.co/api/v2/pokemon?limit=${LIMIT}&offset=${currentOffset}`,
      );

      console.log("Response status:", response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Received data:", data.results?.length || 0, "Pokemon");

      if (data.results.length === 0) {
        setHasMore(false);
        setLoading(false);
        return;
      }

      const detailedPokemonData = await Promise.all(
        data.results.map(async (pokemon: any) => {
          const pokemonResponse = await fetch(pokemon.url);
          if (!pokemonResponse.ok) {
            throw new Error(`Failed to fetch ${pokemon.name}`);
          }
          const pokemonDetails = await pokemonResponse.json();
          return {
            name: pokemonDetails.name,
            image: pokemonDetails.sprites.front_default,
            imageBack: pokemonDetails.sprites.back_default,
            types: pokemonDetails.types,
            id: pokemonDetails.id,
          };
        }),
      );

      console.log("Successfully loaded", detailedPokemonData.length, "Pokemon");

      // Filter out duplicates
      const newPokemon = detailedPokemonData.filter(
        (pokemon) => !loadedIds.has(pokemon.id),
      );

      if (newPokemon.length > 0) {
        setAllPokemon((prev) => [...prev, ...newPokemon]);
        setLoadedIds((prev) => {
          const updated = new Set(prev);
          newPokemon.forEach((pokemon) => updated.add(pokemon.id));
          return updated;
        });
      }

      setOffset(currentOffset + LIMIT);
    } catch (error) {
      console.error("Error fetching pokemon data:");
      console.error(
        "Error type:",
        error instanceof Error ? error.constructor.name : typeof error,
      );
      console.error(
        "Error message:",
        error instanceof Error ? error.message : String(error),
      );
      console.error(
        "Full error:",
        JSON.stringify(error, Object.getOwnPropertyNames(error)),
      );
    } finally {
      setLoading(false);
    }
  }

  const loadMore = useCallback(() => {
    if (!loading && hasMore && !searchQuery && !selectedType) {
      fetchPokemonData(offset);
    }
  }, [loading, hasMore, offset, searchQuery, selectedType]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setAllPokemon([]);
    setPokemonData([]);
    setLoadedIds(new Set());
    setOffset(0);
    setHasMore(true);
    await fetchPokemonData(0);
    setRefreshing(false);
  }, []);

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

  const renderPokemonCard = ({ item: pokemon }: { item: Pokemon }) => {
    return (
      <View style={styles.cardContainer}>
        <Pressable
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          onPress={() =>
            router.push({
              pathname: "/detail",
              params: { name: pokemon.name, id: pokemon.id.toString() },
            })
          }
        >
          <LinearGradient
            colors={[
              colorByType(pokemon.types[0].type.name),
              colorByType(pokemon.types[0].type.name) + "DD",
            ]}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.cardInner}>
              <View style={styles.cardTop}>
                <Text style={styles.pokemonId}>
                  #{String(pokemon.id).padStart(3, "0")}
                </Text>
                <View style={styles.pokeball}>
                  <View style={styles.pokeballInner} />
                </View>
              </View>

              <View style={styles.imageContainer}>
                <Image
                  source={{ uri: pokemon.image }}
                  style={styles.pokemonImage}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.pokemonName} numberOfLines={1}>
                  {pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1)}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Pokedex</Text>
        <Text style={styles.subtitle}>
          Search for a Pokemon by name using its National Pokedex number
        </Text>
        <View style={styles.topActionsContainer}>
          <BlurView intensity={40} tint="light" style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={20}
              color="rgba(0, 0, 0, 0.5)"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Name or Pokedex Number"
              placeholderTextColor="rgba(0, 0, 0, 0.4)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </BlurView>

          <Pressable style={styles.menuButton}>
            <Ionicons name="menu" size={28} color="#1a1a1a" />
          </Pressable>
        </View>

        {/* Type Filter Buttons */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.typeFilterContainer}
          contentContainerStyle={styles.typeFilterContent}
        >
          {pokemonTypes.map((type) => {
            const isActive =
              selectedType === type ||
              (selectedType === null && type === "all");
            const typeColor = colorByType(type);

            return (
              <Pressable
                key={type}
                onPress={() => setSelectedType(type === "all" ? null : type)}
                style={[
                  styles.typeFilterButton,
                  // Jika aktif, pakai warna solid dari tipe tersebut
                  isActive && {
                    backgroundColor: type === "all" ? "#667eea" : typeColor,
                    borderColor: type === "all" ? "#667eea" : typeColor,
                  },
                  // Jika tidak aktif, tetap tampilkan warna transparan tipis (opsional)
                  !isActive &&
                    type !== "all" && {
                      backgroundColor: typeColor + "20", // Lebih tipis saat tidak aktif
                      borderColor: typeColor + "40",
                    },
                ]}
              >
                <Text
                  style={[
                    styles.typeFilterText,
                    isActive && styles.typeFilterTextActive,
                  ]}
                >
                  {type.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={pokemonData}
        renderItem={renderPokemonCard}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper} // Memberi jarak antar kolom
        contentContainerStyle={styles.listContent}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#667eea"]}
            tintColor="#667eea"
          />
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator
              size="large"
              color="#667eea"
              style={styles.loader}
            />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    marginTop: 40,
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: "#ffffff",
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#1a1a1a",
    marginBottom: 16,
    textShadowColor: "rgba(0, 0, 0, 0.1)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    fontFamily: "Poppins_700Bold",
  },
  subtitle: {
    fontSize: 14,
    color: "#1a1a1a",
    marginBottom: 16,
    textShadowColor: "rgba(0, 0, 0, 0.05)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
    fontFamily: "Poppins_400Regular",
  },
  topActionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12, // Memberikan jarak antara search bar dan icon
    marginBottom: 16,
  },
  searchContainer: {
    flex: 1, // Agar search bar mengambil sisa ruang yang ada
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    paddingHorizontal: 16,
  },
  menuButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: "#1a1a1a",
    fontFamily: "Poppins_400Regular",
  },
  typeFilterContainer: {
    marginTop: 12,
  },
  typeFilterContent: {
    paddingRight: 16,
  },
  typeFilterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
  },
  typeFilterButtonActive: {
    backgroundColor: "#667eea",
    borderColor: "#667eea",
  },
  typeFilterText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1a1a1a",
    fontFamily: "Poppins_600SemiBold",
  },
  typeFilterTextActive: {
    color: "#ffffff",
  },
  columnWrapper: {
    justifyContent: "space-between",
    marginBottom: 16,
  },
  listContent: {
    padding: 16,
  },
  cardContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  card: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.8,
  },
  cardGradient: {
    width: "100%",
    minHeight: 180,
  },
  cardInner: {
    padding: 16,
    minHeight: 180,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pokeball: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  pokeballInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.4)",
  },
  imageContainer: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  cardBottom: {
    marginTop: 8,
  },
  pokemonName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textAlign: "center",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    fontFamily: "Poppins_700Bold",
    textTransform: "capitalize",
  },
  pokemonId: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.8)",
    fontFamily: "Poppins_600SemiBold",
  },
  pokemonImage: {
    width: 100,
    height: 100,
  },
  loader: {
    marginVertical: 20,
  },
});
