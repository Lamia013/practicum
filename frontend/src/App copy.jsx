
import { useEffect, useState } from "react";

function App() {
  const [message, setMessage] = useState("Connecting to backend...");

  useEffect(() => {
    fetch("http://localhost:5000/api/health", {
      method: "GET",
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend request failed");
        }
        return response.json();
      })
      .then((data) => {
        setMessage(data.message);
      })
      .catch((error) => {
        console.error("Backend error:", error);
        setMessage("Backend connection failed!");
      });
  }, []);

  return (
    <div>
      <h1>Event Ticket Manager</h1>
      <p>{message}</p>
    </div>
  );
}

export default App;