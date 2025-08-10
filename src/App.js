import React, { useState, useEffect, useCallback, useRef } from "react";
import "./App.css";
import PokemonCard from "./PokemonCard";

const POKEAPI_URL = "https://pokeapi.co/api/v2/pokemon";
const POKEMON_BATCH_SIZE = 50;
const MAX_POKEMON = 1302;

function App() {
  const [pokemonList, setPokemonList] = useState([]);
  const [allPokemon, setAllPokemon] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pokemonIndex, setPokemonIndex] = useState([]);
  const [showShiny, setShowShiny] = useState(false);
  const loadedPokemonIds = useRef(new Set());

  // Load initial index and first batch of Pokémon
  useEffect(() => {
    fetchPokemonIndex();
    fetchPokemon(0);
  }, []);

  // Fetch more Pokémon when offset changes
  useEffect(() => {
    if (offset !== 0) fetchPokemon(offset);
  }, [offset]);

  // Set up and clean up infinite scroll listener
  useEffect(() => {
    const cleanup = setupInfiniteScroll();
    return cleanup;
  }, [loading]);

  // Trigger search when search term changes
  useEffect(() => {
    handleSearch();
  }, [searchTerm]);

  // Fetch index of all Pokémon names and IDs (used for search lookup)
  async function fetchPokemonIndex() {
    const res = await fetch(`${POKEAPI_URL}?limit=${MAX_POKEMON}`);
    const data = await res.json();
    setPokemonIndex(data.results.map((poke, i) => ({ name: poke.name, id: i + 1 })));
  }

  // Fetch a batch of Pokémon based on current offset
  const fetchPokemon = useCallback(async (currentOffset) => {
    if (loading || currentOffset >= MAX_POKEMON) return;
    setLoading(true);

    const res = await fetch(`${POKEAPI_URL}?limit=${POKEMON_BATCH_SIZE}&offset=${currentOffset}`);
    const data = await res.json();

    const newPokemons = await Promise.all(data.results.map(async (poke) => {
      const details = await fetchPokemonDetails(poke);
      return details || createPlaceholderPokemon(poke.name);
    }));

    setAllPokemon((prev) => {
      const filtered = prev.filter(p => !newPokemons.some(n => p.name === n.name));
      return [...filtered, ...newPokemons];
    });
    setPokemonList((prev) => {
      const filtered = prev.filter(p => !newPokemons.some(n => p.name === n.name));
      return [...filtered, ...newPokemons];
    });

    setLoading(false);
  }, [loading]);

  // Fetch details and description for a given Pokémon
  async function fetchPokemonDetails(poke) {
    // Leave in case you want to check the placeholder cards.
    //if (poke.name === "bulbasaur") return null;
    const pokeRes = await fetchData(poke.url);
    if (!pokeRes || loadedPokemonIds.current.has(pokeRes.id)) return null;

    loadedPokemonIds.current.add(pokeRes.id);

    const speciesRes = await fetchData(pokeRes.species.url);
    pokeRes.description = speciesRes?.flavor_text_entries.find(entry => entry.language.name === "en")?.flavor_text.replace(/\f/g, " ") || "No description available.";
    return pokeRes;
  }

  // Create a placeholder for a Pokémon if fetching fails
  function createPlaceholderPokemon(name) {
    return {
      id: name,
      name: name,
      sprites: { front_default: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/201-question.png" },
      description: "Loading...",
      types: [],
      abilities: [],
      stats: []
    };
  }

  // Safely fetch JSON from a URL with error handling
  async function fetchData(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Bad response from server");
      return await res.json();
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  // Setup infinite scrolling to load more Pokémon near page bottom
  function setupInfiniteScroll() {
    let timeout;
    const handleScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 100 && !loading) {
          setOffset((prevOffset) => Math.min(prevOffset + POKEMON_BATCH_SIZE, MAX_POKEMON));
        }
      }, 200);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(timeout);
    };
  }

  // Search handler for Pokémon name or ID input
  async function handleSearch() {
    const searchId = parseInt(searchTerm);
    const searchName = searchTerm.toLowerCase();

    if (!searchTerm) return setPokemonList(allPokemon);

    const filtered = allPokemon.filter(p => {
      const isIdMatch = !isNaN(searchId) && p.id === searchId;
      const isNameMatch = p.name.includes(searchName);
      return isIdMatch || (!searchId && isNameMatch);
    });

    if (filtered.length > 0) {
      setPokemonList(filtered);

      // Fetch any search results that exist in index but are not yet loaded
      const missingFromIndex = pokemonIndex.filter(
        p => p.name.includes(searchName) && !allPokemon.some(ap => ap.name === p.name)
      );

      if (missingFromIndex.length > 0) {
        const newlyFetched = await Promise.all(
          missingFromIndex.map(async (p) => {
            const result = await fetchPokemonDetails({ url: `${POKEAPI_URL}/${p.id}`, name: p.name });
            return result;
          })
        );

        const validFetched = newlyFetched.filter(Boolean);
        if (validFetched.length > 0) {
          setAllPokemon(prev => [...prev, ...validFetched]);
          setPokemonList(prev => [...prev, ...validFetched.filter(p => p.name.includes(searchName))]);
        }
      }

      return;
    }

    // Handle direct single match not in allPokemon yet
    const indexEntry = pokemonIndex.find(p => p.name.includes(searchName) || p.id === searchId);
    if (indexEntry) {
      const fetchedPokemon = await fetchPokemonDetails({ url: `${POKEAPI_URL}/${indexEntry.id}`, name: indexEntry.name });
      if (fetchedPokemon) setPokemonList([fetchedPokemon]);
    } else {
      setPokemonList([]);
    }
  }

  return (
    <div className="App">
      <h1>Pokédex</h1>
      <form onSubmit={(e) => e.preventDefault()}>
        <input
          className="SearchBar"
          type="text"
          placeholder="Search Pokémon by name or number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </form>
      <label style={{ display: "block", margin: "1rem 0" }}>
        <input type="checkbox" checked={showShiny} onChange={() => setShowShiny(!showShiny)} /> Show shiny Pokémon
      </label>
      <div className="pokemon-container">
        {pokemonList.map((pokemon) => (
          <PokemonCard key={pokemon.id} pokemon={pokemon} shiny={showShiny} />
        ))}
      </div>
      {loading && <div className="pokeball-loader" />}
    </div>
  );
}

export default App;
