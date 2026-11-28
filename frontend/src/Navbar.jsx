
function Navbar() {
    return (
        <div className="navBar">

            {/* Top Navbar */}
            <div className="topNavBar">

                <div className="logo">
                    <img src="" alt="logo" />
                </div>

                <div className="searchBox">
                    <input type="text" placeholder="Find Your Search" />
                    <i className="fa-solid fa-magnifying-glass"></i>
                </div>

                <div className="info">
                    <div className="contactCard">
                        <i className="fa-solid fa-headphones"></i>
                        <div>
                            <small>Contact</small>
                            <p>(+880) 1581 773 773</p>
                        </div>
                    </div>

                    <div className="dateAndTimeCard">
                        <i className="fa-regular fa-clock"></i>
                        <div>
                            <small>Mon-Fri</small>
                            <p>24/7 Hours</p>
                        </div>
                    </div>
                </div>

            </div>

            {/* Supporting Navbar */}
            <div className="supportingBar">

                <div className="menuBar">
                    <a href="#" className="active">Home</a>
                    <a href="#">Events</a>
                    <a href="#">Contact Us</a>
                </div>

                <div className="shortCutButton">

                    <div className="shippingCard">
                        <p>Discover Events <span>Near You</span></p>
                    </div>

                    <div className="account">
                        <i className="fa-regular fa-user"></i>
                    </div>

                    <div className="like">
                        <i className="fa-regular fa-heart"></i>
                        <p>0</p>
                    </div>

                    <div className="cart">
                        <i className="fa-solid fa-ticket"></i>
                        <p>0</p>
                    </div>

                </div>

            </div>

        </div>
    );
}

export default Navbar;
