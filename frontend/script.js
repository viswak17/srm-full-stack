async function sendData() {
    const raw = document.getElementById("input").value;

    const input = raw
        .split("\n")
        .map(x => x.trim())
        .filter(x => x);

    try {
        const res = await fetch("http://localhost:3000/bfhl", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ data: input })
        });

        const data = await res.json();

        document.getElementById("output").innerText =
            JSON.stringify(data, null, 2);

    } catch (err) {
        document.getElementById("output").innerText =
            "❌ Error connecting to backend";
    }
}