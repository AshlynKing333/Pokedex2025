import React from "react";
import "./PokemonCard.css"; // Style file

// Helper function to check if a Pokémon ID is valid (either a number or a numeric string)
function isValidPokemonId(id) {
  return typeof id === "number" || !isNaN(parseInt(id));
}

// Component to display individual Pokémon card
const PokemonCard = ({ pokemon, shiny }) => {
  // Capitalize the first letter of the Pokémon's name
  const name = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);

  // Get a comma-separated list of Pokémon types
  const pokeTypes = pokemon.types.map((el) => el.type.name).join(", ");

  // Determine which sprite to display: shiny, default, or fallback placeholder
  const spriteUrl = isValidPokemonId(pokemon.id)
    ? shiny
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${pokemon.id}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`
    : pokemon.sprites?.front_default || "fallback-image-url.png"; // Optional fallback if ID is not valid or sprite is missing

  return (
    <div className="pokemon-card">
      <div className="flip-card">
        <div className="flip-card-inner">
          {/* Front of the card: shows the image and Pokémon name with ID */}
          <div className="flip-card-front">
            <img src={spriteUrl} alt={name} />
            <h3>#{pokemon.id.toString().padStart(3, "0")} {name}</h3>
          </div>

          {/* Back of the card: shows the description and type(s) */}
          <div className="flip-card-back">
            <h3>{name}</h3>
            <small>Type: <span>{pokeTypes}</span></small>
            <p>{pokemon.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PokemonCard;
