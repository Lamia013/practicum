import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "node:dns";
import bcrypt from "bcryptjs";

import User from "./models/User.js";
import Organization from "./models/Organization.js";
import Admin from "./models/Admin.js";
import Event from "./models/Event.js";
import Ticket from "./models/Ticket.js";
import Payment from "./models/Payment.js";
import Feedback from "./models/Feedback.js";

dotenv.config();
dns.setServers(["1.1.1.1", "1.0.0.1"]);

async function seedDatabase() {
    try {
        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            throw new Error("DATABASE_URL is missing.");
        }

        await mongoose.connect(databaseUrl);
        console.log("Connected to MongoDB Atlas.");

        // Prevent accidental duplicate seed data
        const existingUser = await User.findOne({
            email: "lamia@example.com"
        });

        if (existingUser) {
            throw new Error(
                "Sample data already exists. Seed operation stopped."
            );
        }

        // Hash sample passwords
        const hashedPassword = await bcrypt.hash("Test12345!", 10);

        // 1. CREATE ADMIN
        const admin = await Admin.create({
            firstName: "System",
            lastName: "Admin",
            email: "admin@example.com",
            password: hashedPassword,
            phoneNumbers: ["01710000001"]
        });

        // 2. CREATE ORGANIZATIONS
        const organizations = await Organization.insertMany([
            {
                firstName: "Rahim",
                lastName: "Ahmed",
                email: "rahim@events.com",
                password: hashedPassword,
                location: {
                    city: "Dhaka",
                    road: "Gulshan Avenue",
                    zipCode: "1212"
                },
                website: "https://example.com",
                phoneNumbers: ["01710000002", "01810000002"],
                managedBy: admin._id
            },
            {
                firstName: "Nusrat",
                lastName: "Jahan",
                email: "nusrat@events.com",
                password: hashedPassword,
                location: {
                    city: "Chattogram",
                    road: "GEC Circle",
                    zipCode: "4000"
                },
                website: "https://example.org",
                phoneNumbers: ["01710000003"]
            }
        ]);

        // 3. CREATE USERS
        const users = await User.insertMany([
            {
                firstName: "Lamia",
                lastName: "Jamal",
                email: "lamia@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000004"],
                favoriteEvents: [],
                bookedTickets: []
            },
            {
                firstName: "Sadia",
                lastName: "Islam",
                email: "sadia@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000005"],
                favoriteEvents: [],
                bookedTickets: []
            },
            {
                firstName: "Tanvir",
                lastName: "Hasan",
                email: "tanvir@example.com",
                password: hashedPassword,
                phoneNumbers: ["01710000006"],
                favoriteEvents: [],
                bookedTickets: []
            }
        ]);

        // 4. CHECK INSERTED RECORDS
        const org1 = organizations[0];
        const org2 = organizations[1];

        const user1 = users[0];
        const user2 = users[1];
        const user3 = users[2];

        if (!org1 || !org2 || !user1 || !user2 || !user3) {
            throw new Error("Failed to create organizations or users.");
        }

        // 5. CREATE EVENTS
        const sampleEvents = await Event.insertMany([

            // 1. EXHIBITION
            {
                title: "Dhaka International Art Exhibition 2027",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Exhibition",
                tags: ["Art", "Painting", "Exhibition"],
                description: "Explore paintings, sculptures and creative artwork from talented local and international artists.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "Photography Through the Lens",
                venue: "Drik Gallery, Dhaka",
                category: "Exhibition",
                tags: ["Photography", "Art", "Exhibition"],
                description: "A photography exhibition featuring stunning portraits, landscapes and documentary photographs.",
                totalSeats: 150,
                organization: org2._id
            },
            {
                title: "Bangladesh Heritage Exhibition",
                venue: "Bangladesh National Museum, Dhaka",
                category: "Exhibition",
                tags: ["Heritage", "History", "Culture"],
                description: "Discover the history, traditions and cultural heritage of Bangladesh through historical collections.",
                totalSeats: 250,
                organization: org1._id
            },
            {
                title: "Modern Architecture Exhibition",
                venue: "Bengal Shilpalay, Dhaka",
                category: "Exhibition",
                tags: ["Architecture", "Design", "Exhibition"],
                description: "Explore innovative architectural designs and creative concepts from emerging architects.",
                totalSeats: 180,
                organization: org2._id
            },
            {
                title: "Contemporary Art Showcase",
                venue: "La Galerie, Alliance Française de Dhaka",
                category: "Exhibition",
                tags: ["Contemporary Art", "Painting", "Creative"],
                description: "A showcase of contemporary paintings and mixed-media artwork by modern artists.",
                totalSeats: 200,
                organization: org1._id
            },
            {
                title: "Book and Publishing Exhibition",
                venue: "Bangla Academy, Dhaka",
                category: "Exhibition",
                tags: ["Books", "Publishing", "Literature"],
                description: "Discover new publications, independent publishers and collections from local authors.",
                totalSeats: 500,
                organization: org2._id
            },
            {
                title: "Science and Innovation Exhibition",
                venue: "Bangladesh National Science and Technology Museum, Dhaka",
                category: "Exhibition",
                tags: ["Science", "Innovation", "Discovery"],
                description: "Explore scientific discoveries, interactive displays and innovative technological projects.",
                totalSeats: 350,
                organization: org1._id
            },

            // 2. TECHNOLOGY
            {
                title: "Bangladesh Tech Summit 2027",
                venue: "BICC, Dhaka",
                category: "Technology",
                tags: ["Technology", "IT", "Conference"],
                description: "Explore emerging technologies, software development and digital innovation with industry experts.",
                totalSeats: 500,
                organization: org1._id
            },
            {
                title: "AI and Machine Learning Conference",
                venue: "IUB, Bashundhara, Dhaka",
                category: "Technology",
                tags: ["AI", "Machine Learning", "Technology"],
                description: "Learn about artificial intelligence, machine learning applications and the future of intelligent systems.",
                totalSeats: 300,
                organization: org2._id
            },
            {
                title: "National Hackathon 2027",
                venue: "Daffodil International University, Dhaka",
                category: "Technology",
                tags: ["Hackathon", "Programming", "Competition"],
                description: "A programming competition where developers collaborate to build innovative software solutions.",
                totalSeats: 200,
                organization: org1._id
            },
            {
                title: "Cyber Security Awareness Summit",
                venue: "BRAC University, Dhaka",
                category: "Technology",
                tags: ["Cybersecurity", "Networking", "IT"],
                description: "Discover cybersecurity practices, digital privacy and modern approaches to protecting online systems.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "Web Development Bootcamp",
                venue: "IUBAT, Uttara, Dhaka",
                category: "Technology",
                tags: ["Web Development", "Programming", "Workshop"],
                description: "A practical workshop covering frontend development, backend technologies and modern web applications.",
                totalSeats: 150,
                organization: org1._id
            },
            {
                title: "Robotics and Automation Expo",
                venue: "Bangladesh University of Engineering and Technology, Dhaka",
                category: "Technology",
                tags: ["Robotics", "Automation", "Engineering"],
                description: "Experience innovative robotics projects, automation systems and engineering demonstrations.",
                totalSeats: 350,
                organization: org2._id
            },
            {
                title: "Startup and Digital Innovation Forum",
                venue: "Radisson Blu Dhaka Water Garden",
                category: "Technology",
                tags: ["Startup", "Innovation", "Digital"],
                description: "Connect with technology entrepreneurs and discover new digital products and startup ideas.",
                totalSeats: 400,
                organization: org1._id
            },

            // 3. ACADEMIC
            {
                title: "National Science Conference 2027",
                venue: "University of Dhaka",
                category: "Academic",
                tags: ["Science", "Research", "Conference"],
                description: "An academic conference featuring research presentations and discussions on scientific developments.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "International Research Symposium",
                venue: "North South University, Dhaka",
                category: "Academic",
                tags: ["Research", "Education", "Symposium"],
                description: "Researchers and academics gather to share research findings and discuss new academic ideas.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "University Career and Education Fair",
                venue: "IUBAT, Uttara, Dhaka",
                category: "Academic",
                tags: ["Education", "Career", "University"],
                description: "Meet university representatives and explore higher education and academic opportunities.",
                totalSeats: 400,
                organization: org1._id
            },
            {
                title: "National Debate Championship",
                venue: "Bangladesh University of Professionals, Dhaka",
                category: "Academic",
                tags: ["Debate", "Competition", "Education"],
                description: "Students compete in an academic debate championship covering important national and international topics.",
                totalSeats: 200,
                organization: org2._id
            },
            {
                title: "Academic Writing Workshop",
                venue: "East West University, Dhaka",
                category: "Academic",
                tags: ["Writing", "Research", "Workshop"],
                description: "Learn academic writing, research paper preparation and proper citation techniques.",
                totalSeats: 120,
                organization: org1._id
            },
            {
                title: "Mathematics Olympiad 2027",
                venue: "University of Asia Pacific, Dhaka",
                category: "Academic",
                tags: ["Mathematics", "Olympiad", "Competition"],
                description: "A mathematics competition encouraging students to develop logical thinking and problem-solving skills.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "Business and Economics Seminar",
                venue: "Independent University, Bangladesh, Dhaka",
                category: "Academic",
                tags: ["Business", "Economics", "Seminar"],
                description: "An academic seminar exploring economic trends, business strategies and financial developments.",
                totalSeats: 180,
                organization: org1._id
            },

            // 4. CULTURAL
            {
                title: "Pohela Boishakh Celebration 2027",
                venue: "Ramna Batamul, Dhaka",
                category: "Cultural",
                tags: ["Pohela Boishakh", "Bengali Culture", "Festival"],
                description: "Celebrate the Bengali New Year with traditional music, cultural performances and festive activities.",
                totalSeats: 1000,
                organization: org1._id
            },
            {
                title: "Bangladesh Folk Culture Festival",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Cultural",
                tags: ["Folk Music", "Tradition", "Culture"],
                description: "Experience traditional folk songs, dance performances and cultural traditions from across Bangladesh.",
                totalSeats: 500,
                organization: org2._id
            },
            {
                title: "International Language Day Celebration",
                venue: "Central Shaheed Minar, Dhaka",
                category: "Cultural",
                tags: ["Language", "Heritage", "Culture"],
                description: "A cultural gathering celebrating linguistic diversity and the history of the Bengali language movement.",
                totalSeats: 700,
                organization: org1._id
            },
            {
                title: "Traditional Dance Festival",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Cultural",
                tags: ["Dance", "Traditional", "Performance"],
                description: "Enjoy traditional dance performances representing the diverse cultural heritage of Bangladesh.",
                totalSeats: 350,
                organization: org2._id
            },
            {
                title: "International Cultural Exchange Festival",
                venue: "BICC, Dhaka",
                category: "Cultural",
                tags: ["International", "Culture", "Festival"],
                description: "Experience music, dance, food and traditions from different countries in one cultural gathering.",
                totalSeats: 600,
                organization: org1._id
            },
            {
                title: "Pitha and Traditional Food Festival",
                venue: "Bangladesh Folk Art and Craft Foundation, Sonargaon",
                category: "Cultural",
                tags: ["Traditional Food", "Pitha", "Heritage"],
                description: "Discover traditional Bengali pitha, homemade delicacies and regional food traditions.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "Baul Music and Heritage Night",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Cultural",
                tags: ["Baul", "Folk Music", "Heritage"],
                description: "An evening dedicated to traditional Baul music and the musical heritage of rural Bangladesh.",
                totalSeats: 300,
                organization: org1._id
            },

            // 5. CHILDREN
            {
                title: "Kids Science Adventure Day",
                venue: "Bangladesh National Science and Technology Museum, Dhaka",
                category: "Children",
                tags: ["Kids", "Science", "Learning"],
                description: "An interactive science experience where children explore experiments and exciting scientific discoveries.",
                totalSeats: 200,
                organization: org1._id
            },
            {
                title: "Children's Art and Drawing Competition",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Children",
                tags: ["Drawing", "Art", "Competition"],
                description: "A creative drawing competition where young artists can express their imagination through artwork.",
                totalSeats: 150,
                organization: org2._id
            },
            {
                title: "Magic Show for Little Stars",
                venue: "Shilpakala Academy, Dhaka",
                category: "Children",
                tags: ["Magic", "Entertainment", "Kids"],
                description: "A fun-filled magic show featuring exciting tricks, comedy and interactive performances for children.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "Kids Storytelling Fastival",
                venue: "Bishwo Shahitto Kendro, Dhaka",
                category: "Children",
                tags: ["Storytelling", "Books", "Kids"],
                description: "A storytelling event featuring imaginative tales, interactive reading and creative activities.",
                totalSeats: 120,
                organization: org2._id
            },
            {
                title: "Little Chefs Cooking Workshop",
                venue: "Gulshan Club, Dhaka",
                category: "Children",
                tags: ["Cooking", "Workshop", "Kids"],
                description: "A beginner-friendly cooking workshop where children learn to prepare simple and delicious snacks.",
                totalSeats: 80,
                organization: org1._id
            },
            {
                title: "Children's Puppet Theatre",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Children",
                tags: ["Puppet Show", "Theatre", "Entertainment"],
                description: "Enjoy entertaining puppet performances featuring colourful characters and fun stories for children.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "Young Explorers Adventure Camp",
                venue: "Bangladesh Military Museum, Dhaka",
                category: "Children",
                tags: ["Adventure", "Learning", "Kids"],
                description: "An educational adventure experience featuring team activities, discovery challenges and interactive learning.",
                totalSeats: 100,
                organization: org1._id
            },

            // 6. ANIME
            {
                title: "Dhaka Anime Carnival 2027",
                venue: "BICC, Dhaka",
                category: "Anime",
                tags: ["Anime", "Cosplay", "Convention"],
                description: "A celebration of anime featuring cosplay competitions, fan merchandise, games and community activities.",
                totalSeats: 1000,
                organization: org1._id
            },
            {
                title: "Anime Cosplay Championship",
                venue: "Jamuna Future Park, Dhaka",
                category: "Anime",
                tags: ["Cosplay", "Anime", "Competition"],
                description: "Cosplayers showcase their favourite anime characters through costumes, performances and creative presentations.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "Japanese Anime and Culture Festival",
                venue: "Alliance Française de Dhaka",
                category: "Anime",
                tags: ["Anime", "Japanese Culture", "Festival"],
                description: "Explore Japanese animation, culture, art and entertainment through fan activities and screenings.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "Anime Movie Screening Night",
                venue: "Star Cineplex, Bashundhara City, Dhaka",
                category: "Anime",
                tags: ["Anime", "Movie", "Screening"],
                description: "Enjoy a special anime movie screening experience with fellow animation fans.",
                totalSeats: 180,
                organization: org2._id
            },
            {
                title: "Manga and Illustration Workshop",
                venue: "Bengal Shilpalay, Dhaka",
                category: "Anime",
                tags: ["Manga", "Drawing", "Workshop"],
                description: "Learn manga illustration techniques, character design and anime-inspired drawing from local artists.",
                totalSeats: 100,
                organization: org1._id
            },
            {
                title: "Anime Gaming Tournament",
                venue: "Jamuna Future Park, Dhaka",
                category: "Anime",
                tags: ["Anime", "Gaming", "Tournament"],
                description: "Compete in anime-inspired gaming challenges and enjoy interactive activities with other fans.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "Anime Fan Meetup and Merchandise Fair",
                venue: "Bali Arcade, Chattogram",
                category: "Anime",
                tags: ["Anime", "Fan Meetup", "Merchandise"],
                description: "Meet fellow anime fans, explore merchandise collections and participate in community activities.",
                totalSeats: 350,
                organization: org1._id
            },

            // 7. CONCERT
            {
                title: "Dhaka Music Festival 2027",
                venue: "Army Stadium, Dhaka",
                category: "Concert",
                tags: ["Music", "Concert", "Live"],
                description: "An exciting live music festival featuring popular Bangladeshi singers and bands.",
                totalSeats: 2000,
                organization: org1._id
            },
            {
                title: "Rock Nation Live",
                venue: "International Convention City Bashundhara, Dhaka",
                category: "Concert",
                tags: ["Rock", "Live Music", "Bands"],
                description: "Experience an energetic rock concert featuring renowned local rock bands.",
                totalSeats: 1500,
                organization: org2._id
            },
            {
                title: "Acoustic Evening Under the Stars",
                venue: "Gulshan Club, Dhaka",
                category: "Concert",
                tags: ["Acoustic", "Live Music", "Music"],
                description: "Enjoy an intimate acoustic music evening featuring soulful performances by talented artists.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "Classical Music Night",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Concert",
                tags: ["Classical Music", "Instrumental", "Live"],
                description: "A musical evening celebrating classical compositions and traditional instrumental performances.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "Indie Music Festival",
                venue: "Aloki, Tejgaon, Dhaka",
                category: "Concert",
                tags: ["Indie", "Music Festival", "Live"],
                description: "Discover independent musicians and enjoy original performances from emerging artists.",
                totalSeats: 800,
                organization: org1._id
            },
            {
                title: "Bangla Band Music Night",
                venue: "BICC, Dhaka",
                category: "Concert",
                tags: ["Bangla Band", "Rock", "Concert"],
                description: "A special concert celebrating Bangla band music with performances by popular bands.",
                totalSeats: 1200,
                organization: org2._id
            },
            {
                title: "Symphony Orchestra Live",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Concert",
                tags: ["Orchestra", "Symphony", "Classical"],
                description: "Experience a live orchestral performance featuring classical and contemporary musical compositions.",
                totalSeats: 500,
                organization: org1._id
            },

            // 8. DRAMA
            {
                title: "Theatre Night: The Last Letter",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Drama",
                tags: ["Theatre", "Drama", "Stage Play"],
                description: "A captivating stage production exploring human relationships, memories and the meaning of life.",
                totalSeats: 250,
                organization: org1._id
            },
            {
                title: "Macbeth: A Stage Adaptation",
                venue: "National Theatre Hall, Dhaka",
                category: "Drama",
                tags: ["Shakespeare", "Drama", "Theatre"],
                description: "Experience a theatrical adaptation of Shakespeare's classic tragedy Macbeth.",
                totalSeats: 300,
                organization: org2._id
            },
            {
                title: "Comedy Theatre Evening",
                venue: "Bengal Shilpalay, Dhaka",
                category: "Drama",
                tags: ["Comedy", "Theatre", "Entertainment"],
                description: "Enjoy an entertaining stage production filled with humour, witty dialogue and unexpected situations.",
                totalSeats: 200,
                organization: org1._id
            },
            {
                title: "The Silent Room",
                venue: "Experimental Theatre Hall, Dhaka",
                category: "Drama",
                tags: ["Experimental Theatre", "Drama", "Performance"],
                description: "An experimental theatrical performance exploring emotions and human experiences through creative storytelling.",
                totalSeats: 180,
                organization: org2._id
            },
            {
                title: "A Tale of Two Cities",
                venue: "National Theatre Hall, Dhaka",
                category: "Drama",
                tags: ["Classic Literature", "Stage Play", "Drama"],
                description: "A dramatic stage adaptation inspired by Charles Dickens' famous historical novel.",
                totalSeats: 350,
                organization: org1._id
            },
            {
                title: "Campus Theatre Festival",
                venue: "University of Dhaka",
                category: "Drama",
                tags: ["Campus", "Theatre", "Festival"],
                description: "A university theatre festival featuring original stage productions by student theatre groups.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "The Forgotten Kingdom",
                venue: "Bangladesh Shilpakala Academy, Dhaka",
                category: "Drama",
                tags: ["Historical Drama", "Theatre", "Stage Play"],
                description: "A historical stage production featuring powerful storytelling, dramatic performances and elaborate costumes.",
                totalSeats: 280,
                organization: org1._id
            },

            // 9. SPORTS
            {
                title: "Dhaka Marathon 2027",
                venue: "Hatirjheel, Dhaka",
                category: "Sports",
                tags: ["Marathon", "Running", "Fitness"],
                description: "A city marathon welcoming professional runners and fitness enthusiasts to participate in a running challenge.",
                totalSeats: 1000,
                organization: org1._id
            },
            {
                title: "National Badminton Championship",
                venue: "Shaheed Suhrawardy Indoor Stadium, Dhaka",
                category: "Sports",
                tags: ["Badminton", "Championship", "Competition"],
                description: "Watch competitive badminton matches featuring talented players from across the country.",
                totalSeats: 500,
                organization: org2._id
            },
            {
                title: "University Football Tournament",
                venue: "Bangladesh Army Stadium, Dhaka",
                category: "Sports",
                tags: ["Football", "University", "Tournament"],
                description: "University football teams compete in an exciting tournament to become the national campus champions.",
                totalSeats: 1500,
                organization: org1._id
            },
            {
                title: "Dhaka Cricket Premier Cup",
                venue: "Sher-e-Bangla National Cricket Stadium, Mirpur",
                category: "Sports",
                tags: ["Cricket", "Tournament", "Sports"],
                description: "Enjoy competitive cricket matches featuring talented teams and exciting sporting action.",
                totalSeats: 2000,
                organization: org2._id
            },
            {
                title: "National Chess Championship",
                venue: "National Sports Council, Dhaka",
                category: "Sports",
                tags: ["Chess", "Competition", "Strategy"],
                description: "A competitive chess championship bringing together skilled players from different regions.",
                totalSeats: 200,
                organization: org1._id
            },
            {
                title: "Cycling Challenge Bangladesh",
                venue: "Purbachal Expressway, Dhaka",
                category: "Sports",
                tags: ["Cycling", "Fitness", "Competition"],
                description: "A cycling competition encouraging fitness enthusiasts to test their endurance and cycling skills.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "National Table Tennis Open",
                venue: "Shaheed Suhrawardy Indoor Stadium, Dhaka",
                category: "Sports",
                tags: ["Table Tennis", "Sports", "Competition"],
                description: "Watch exciting table tennis matches featuring amateur and professional players.",
                totalSeats: 300,
                organization: org1._id
            },

            // 10. OTHER
            {
                title: "Dhaka International Food Festival",
                venue: "BICC, Dhaka",
                category: "Other",
                tags: ["Food", "Festival", "Lifestyle"],
                description: "Explore a variety of local and international cuisines, food stalls and exciting culinary experiences.",
                totalSeats: 1000,
                organization: org1._id
            },
            {
                title: "Pet Lovers Meetup 2027",
                venue: "Gulshan Society Park, Dhaka",
                category: "Other",
                tags: ["Pets", "Community", "Meetup"],
                description: "A community gathering for pet lovers featuring pet activities, adoption awareness and fun competitions.",
                totalSeats: 250,
                organization: org2._id
            },
            {
                title: "Dhaka Photography Walk",
                venue: "Old Dhaka",
                category: "Other",
                tags: ["Photography", "Outdoor", "Community"],
                description: "Join photography enthusiasts for a guided photo walk exploring the streets and architecture of Old Dhaka.",
                totalSeats: 80,
                organization: org1._id
            },
            {
                title: "Board Game and Gaming Meetup",
                venue: "Jamuna Future Park, Dhaka",
                category: "Other",
                tags: ["Board Games", "Gaming", "Community"],
                description: "Meet other gaming enthusiasts and enjoy an afternoon of board games and interactive challenges.",
                totalSeats: 150,
                organization: org2._id
            },
            {
                title: "Charity and Fundraising Gala",
                venue: "Radisson Blu Dhaka Water Garden",
                category: "Other",
                tags: ["Charity", "Fundraising", "Community"],
                description: "An evening dedicated to supporting charitable initiatives through community participation and fundraising.",
                totalSeats: 300,
                organization: org1._id
            },
            {
                title: "Indoor Plant and Gardening Fair",
                venue: "Bangladesh-China Friendship Conference Center, Dhaka",
                category: "Other",
                tags: ["Gardening", "Plants", "Lifestyle"],
                description: "Discover indoor plants, gardening supplies and practical tips for creating green living spaces.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "Cosplay and Creative Costume Meetup",
                venue: "Aloki, Tejgaon, Dhaka",
                category: "Other",
                tags: ["Cosplay", "Creative", "Community"],
                description: "A creative community gathering featuring costume showcases, character performances and photography sessions.",
                totalSeats: 250,
                organization: org1._id
            }
        ]);
        const events = await Event.insertMany([
            {
                title: "Dhaka Music Festival 2027",
                venue: "Army Stadium, Dhaka",
                category: "Music",
                tags: ["Music", "Concert", "Live"],
                description: "An exciting live music festival featuring local artists.",
                totalSeats: 1000,
                organization: org1._id,
                managedBy: admin._id
            },
            {
                title: "Tech Summit Bangladesh",
                venue: "BICC, Dhaka",
                category: "Technology",
                tags: ["Technology", "IT", "Conference"],
                description: "Explore technology, innovation and software development.",
                totalSeats: 500,
                organization: org1._id
            },
            {
                title: "Art and Photography Exhibition",
                venue: "Zainul Gallery, Dhaka",
                category: "Art",
                tags: ["Art", "Photography", "Exhibition"],
                description: "A creative exhibition showcasing photography and artwork.",
                totalSeats: 200,
                organization: org2._id
            },
            {
                title: "Chattogram Food Carnival",
                venue: "Bali Arcade, Chattogram",
                category: "Food",
                tags: ["Food", "Festival", "Entertainment"],
                description: "Discover delicious food and local culinary experiences.",
                totalSeats: 400,
                organization: org2._id
            },
            {
                title: "University Career Fair 2027",
                venue: "IUBAT, Uttara",
                category: "Education",
                tags: ["Career", "Education", "Networking"],
                description: "Meet employers and explore career opportunities.",
                totalSeats: 300,
                organization: org1._id
            }
        ]);

        // 6. CHECK INSERTED EVENTS
        const event1 = events[0];
        const event2 = events[1];
        const event3 = events[2];
        const event4 = events[3];
        const event5 = events[4];

        if (!event1 || !event2 || !event3 || !event4 || !event5) {
            throw new Error("Failed to create events.");
        }

        // 7. CREATE TICKETS
        const tickets = await Ticket.insertMany([
            {
                user: user1._id,
                event: event1._id,
                organization: org1._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user1._id,
                event: event2._id,
                organization: org1._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user2._id,
                event: event3._id,
                organization: org2._id,
                status: "Confirmed",
                date: new Date()
            },
            {
                user: user3._id,
                event: event4._id,
                organization: org2._id,
                status: "Pending",
                date: new Date()
            }
        ]);

        // 8. CHECK INSERTED TICKETS
        const ticket1 = tickets[0];
        const ticket2 = tickets[1];
        const ticket3 = tickets[2];
        const ticket4 = tickets[3];

        if (!ticket1 || !ticket2 || !ticket3 || !ticket4) {
            throw new Error("Failed to create tickets.");
        }

        // 9. UPDATE USER FAVOURITES AND BOOKINGS
        user1.favoriteEvents = [event1._id, event3._id];
        user1.bookedTickets = [ticket1._id, ticket2._id];
        await user1.save();

        user2.favoriteEvents = [event2._id, event4._id];
        user2.bookedTickets = [ticket3._id];
        await user2.save();

        user3.favoriteEvents = [event5._id];
        user3.bookedTickets = [ticket4._id];
        await user3.save();

        // 10. CREATE PAYMENTS
        await Payment.insertMany([
            {
                user: user1._id,
                amount: 1500,
                method: "Card",
                date: new Date()
            },
            {
                user: user1._id,
                amount: 2000,
                method: "bKash",
                date: new Date()
            },
            {
                user: user2._id,
                amount: 1200,
                method: "Nagad",
                date: new Date()
            },
            {
                user: user3._id,
                amount: 800,
                method: "Card",
                date: new Date()
            }
        ]);

        // 11. CREATE FEEDBACK
        await Feedback.insertMany([
            {
                user: user1._id,
                event: event1._id,
                organization: org1._id,
                rating: 5,
                comment: "Amazing music and a wonderful experience!",
                date: new Date()
            },
            {
                user: user2._id,
                event: event3._id,
                organization: org2._id,
                rating: 4,
                comment: "Beautiful artwork and a well-organized exhibition.",
                date: new Date()
            },
            {
                user: user3._id,
                event: event4._id,
                organization: org2._id,
                rating: 5,
                comment: "Great food and a fantastic atmosphere!",
                date: new Date()
            }
        ]);

        console.log("Sample database data inserted successfully!");

    } catch (error) {
        console.error("Database seeding failed:", error);

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log("MongoDB connection closed.");
        }
    }
}

seedDatabase();