import { useEffect } from "react";

const ProtectedPage = () => {
  useEffect(() => {
    // Rufe die geschützte API-Route auf
    fetch("/api/protected")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Nicht authentifiziert");
        }
        return response.json();
      })
      .then((data) => console.log(data))
      .catch((error) => console.error(error));
  }, []);

  return <div>Geschützte Seite - Du bist authentifiziert!</div>;
};

export default ProtectedPage;
