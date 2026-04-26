import {useState} from "react";
import Home from "./auth/Home";
import Login from "./auth/Login";
import Register from "./auth/Register";
import Admin from "./auth/Admin";

function App() {
    const [page, setPage] = useState("home");
    const [loggedIn, setLoggedIn] = useState(false);

    const handleLogin = (role) => {
        console.log("userRole" + role)
        const userRole = role[0]
        setLoggedIn(true);
        if (userRole === "ROLE_ADMIN") {
            console.log("role admin page")
            setPage("admin");
        }

        if (userRole === "ROLE_USER") {
            console.log("role admin page")
            setPage("home");
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        setLoggedIn(false);
        setPage("home");
    };

    return (
        <div>
            {page === "home" && (
                <Home
                    loggedIn={loggedIn}
                    onUploadClick={() => {
                        if (!loggedIn) setPage("login");
                    }}
                />
            )}
            {page === "login" && (
                <Login
                    onLogin={handleLogin}
                    onGoRegister={() => setPage("register")}
                />
            )}
            {page === "register" && (
                <Register
                    onSuccess={() => setPage("login")}
                    onGoLogin={() => setPage("login")}
                />
            )}
            {page === "admin" && (
                <Admin onLogout={handleLogout}/>
            )}
        </div>
    );
}

export default App;