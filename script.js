function recommend() {
    const crop = document.getElementById("crop").value;
    const nitrogen = Number(document.getElementById("nitrogen").value);
    const phosphorus = Number(document.getElementById("phosphorus").value);
    const potassium = Number(document.getElementById("potassium").value);
const organicCarbon = parseFloat(document.getElementById("organicCarbon").value);
    const ph = Number(document.getElementById("ph").value);
    const area = Number(document.getElementById("area").value);
    const location = document.getElementById("location").value.trim();
    const language = document.getElementById("language").value;
    const te = language === "te";



    if (!crop ||
        document.getElementById("nitrogen").value === "" ||
        document.getElementById("phosphorus").value === "" ||
        document.getElementById("potassium").value === "" ||
        document.getElementById("organicCarbon").value === "" ||
document.getElementById("ph").value === "" ||
document.getElementById("area").value === "" ||
document.getElementById("season").value === "" ||
        document.getElementById("location").value.trim() === "" ||
area <= 0 || ph < 0 || ph > 14) {
        alert(te ? "దయచేసి అన్ని వివరాలను సరిగ్గా నమోదు చేయండి." :
            "Please enter all details correctly.");
        return;
    }



    const soilType = ph < 6.5
        ? (te ? "ఆమ్ల నేల" : "Acidic")
        : ph <= 7.5
        ? (te ? "తటస్థానికి దగ్గరగా" : "Near Neutral")
        : (te ? "క్షార నేల" : "Alkaline");

    document.getElementById("result").innerHTML = `
        <h2>${te ? "🌱 నేల ఆరోగ్య డాష్‌బోర్డ్" : "🌱 Soil Health Dashboard"}</h2>

        <h3>${te ? "పంట:" : "Crop:"} ${crop}</h3>
        <p>${te ? "పంట కాలం:" : "Season:"} ${document.getElementById("season").value}</p>

        <div class="nutrient-card">
            <h3>${te ? "నత్రజని (N)" : "Nitrogen (N)"}</h3>
<p>${nitrogen < 280 ? "Low" : nitrogen <= 560 ? "Medium" : "High"}</p>
<p>${nitrogen} kg/ha</p>
        </div>

        <div class="nutrient-card">
            <h3>${te ? "భాస్వరం (P)" : "Phosphorus (P)"}</h3>

<p>${phosphorus < 10 ? "Low" : phosphorus <= 25 ? "Medium" : "High"}</p>
<p>${phosphorus} kg/ha</p>
        </div>

        <div class="nutrient-card">
            <h3>${te ? "పొటాషియం (K)" : "Potassium (K)"}</h3>


            
<p>${potassium < 120 ? "Low" : potassium <= 280 ? "Medium" : "High"}</p>
<p>${potassium} kg/ha</p>
        </div>

<div class="nutrient-card">
    <h3>${te ? "సేంద్రీయ కర్బనం (OC)" : "Organic Carbon (OC)"}</h3>
    <p class="status-medium">
        ${organicCarbon < 0.5 ? "Low" : organicCarbon <= 0.75 ? "Medium" : "High"}
    </p>
    <p>${organicCarbon}%</p>
</div>
    <p>${organicCarbon}%</p>
</div>
<p>${te ? "భూమి విస్తీర్ణం:" : "Land Area:"} ${area} ${te ? "ఎకరాలు" : "acres"}</p>
        <p>${te ? "ప్రాంతం:" : "District / Location:"} ${location}</p>



        <p>${te ? "నేల రకం:" : "Soil Type:"} ${soilType}</p>

        <p>${te
            ? "పంటకు తగిన ఎరువుల సలహా కోసం నేల పరీక్ష నిపుణుడిని సంప్రదించండి."
            : "Please consult a soil-testing expert for crop-specific fertilizer advice."}</p>
    `;
}
function changeLanguage() {
    const language = document.getElementById("language").value;
    const crop = document.getElementById("crop");

    const cropNames = {
        Rice: "వరి",
        Maize: "మొక్కజొన్న",
        Groundnut: "వేరుశెనగ",
        Cotton: "పత్తి",
        Chilli: "మిరప",
        Tomato: "టమాట",
        Wheat: "గోధుమ",
        Sugarcane: "చెరకు",
        Potato: "బంగాళాదుంప",
        Onion: "ఉల్లిపాయ",
        Brinjal: "వంకాయ",
        Okra: "బెండకాయ",
        Soybean: "సోయాబీన్",
        Sunflower: "పొద్దుతిరుగుడు",
        Mustard: "ఆవాలు",
        Millet: "సజ్జలు",
        Sorghum: "జొన్న",
        Banana: "అరటి",
        Mango: "మామిడి",
        Coconut: "కొబ్బరి",
        Turmeric: "పసుపు",
        Ginger: "అల్లం",
        Papaya: "బొప్పాయి"
    };

    for (let option of crop.options) {
        if (option.value === "") {
            option.text = language === "te" ? "పంటను ఎంచుకోండి" : "Select Crop";
        } else {
            option.text = language === "te"
                ? cropNames[option.value]
                : option.value;
        }
    }

    if (language === "te") {
        document.getElementById("title").innerText = "స్మార్ట్ ఎరువుల సిఫార్సు వ్యవస్థ";
        document.getElementById("description").innerText = "మీ పంటలకు సరైన ఎరువుల సూచనలు పొందండి.";
        document.getElementById("cropLabel").innerText = "పంట పేరు నమోదు చేయండి:";
document.getElementById("nitrogenLabel").innerText = "నత్రజని (N) - kg/ha:";
document.getElementById("phosphorusLabel").innerText = "భాస్వరం (P) - kg/ha:";
document.getElementById("potassiumLabel").innerText = "పొటాషియం (K) - kg/ha:";
        document.getElementById("organicCarbonLabel").innerText = "సేంద్రీయ కర్బనం (OC) - %:";
        document.getElementById("phLabel").innerText = "నేల pH:";
        document.getElementById("locationLabel").innerText = "మీ ప్రాంతం నమోదు చేయండి:";
        document.getElementById("seasonLabel").innerText = "పంట కాలాన్ని ఎంచుకోండి:";
document.getElementById("season").options[0].text = "పంట కాలాన్ని ఎంచుకోండి";
document.getElementById("season").options[1].text = "ఖరీఫ్";
document.getElementById("season").options[2].text = "రబీ";
        document.getElementById("recommendButton").innerText = "సిఫార్సు పొందండి";
        document.getElementById("costTitle").innerText = "🧮 ఎరువుల ఖర్చు కాలిక్యులేటర్";
document.getElementById("fertilizerLabel").innerText = "ఎరువు పేరు:";
document.getElementById("quantityLabel").innerText = "పరిమాణం (కిలోలు):";
document.getElementById("priceLabel").innerText = "కిలోకు ధర (₹):";
document.getElementById("calculateButton").innerText = "ఖర్చు లెక్కించండి";
        document.getElementById("organicTitle").innerText = "🌿 సేంద్రియ ఎరువుల సూచనలు";
document.getElementById("organicLabel").innerText = "సేంద్రియ ఎరువును ఎంచుకోండి:";
document.getElementById("organicType").options[0].text = "ఎరువును ఎంచుకోండి";
        document.getElementById("organicType").options[1].text = "వర్మీ కంపోస్టు";
document.getElementById("organicType").options[2].text = "కంపోస్టు";
document.getElementById("organicType").options[3].text = "పశువుల ఎరువు";
document.getElementById("organicType").options[4].text = "వేప పిండి";
document.getElementById("organicType").options[5].text = "పచ్చిరొట్ట ఎరువు";
        document.getElementById("calendarTitle").innerText = "📅 పంటల క్యాలెండర్";
document.getElementById("calendarCropLabel").innerText = "పంటను ఎంచుకోండి:";
document.getElementById("sowingDateLabel").innerText = "🌱 విత్తే / నాటే తేదీ:";        
document.getElementById("calendarCrop").options[0].text = "పంటను ఎంచుకోండి";
        // Soil Types and Suitable Crops - Telugu
document.getElementById("soilCropTitle").innerText = "🌱 నేల రకాలు మరియు అనుకూల పంటలు";
document.getElementById("soilCropDescription").innerText = "అనుకూల పంటలను చూడటానికి మీ నేల రకాన్ని ఎంచుకోండి.";
document.getElementById("soilTypeLabel").innerText = "నేల రకాన్ని ఎంచుకోండి:";

document.getElementById("soilDefault").innerText = "నేల రకాన్ని ఎంచుకోండి";
document.getElementById("sandyOption").innerText = "ఇసుక నేల";
document.getElementById("clayOption").innerText = "బంకమట్టి నేల";
document.getElementById("loamyOption").innerText = "లోమీ నేల";
document.getElementById("siltyOption").innerText = "సిల్ట్ నేల";
document.getElementById("blackOption").innerText = "నల్ల నేల";
document.getElementById("redOption").innerText = "ఎర్ర నేల";

document.getElementById("soilCropButton").innerText = "అనుకూల పంటలను చూడండి";
    } else {
        document.getElementById("title").innerText = "Smart Fertilizer Recommendation System";
        document.getElementById("description").innerText = "Get suitable fertilizer recommendations for your crops.";
        document.getElementById("cropLabel").innerText = "Enter Crop Name:";
        document.getElementById("nitrogenLabel").innerText = "Nitrogen (N):";
        document.getElementById("phosphorusLabel").innerText = "Phosphorus (P):";
        document.getElementById("potassiumLabel").innerText = "Potassium (K):";
        document.getElementById("organicCarbonLabel").innerText = "Organic Carbon (OC) - %:";
        document.getElementById("phLabel").innerText = "Soil pH:";
        document.getElementById("locationLabel").innerText = "Enter Your Location:";
        document.getElementById("recommendButton").innerText = "Get Recommendation";
        document.getElementById("costTitle").innerText = "🧮 Fertilizer Cost Calculator";
document.getElementById("fertilizerLabel").innerText = "Fertilizer Name:";
document.getElementById("quantityLabel").innerText = "Quantity (kg):";
document.getElementById("priceLabel").innerText = "Price per kg (₹):";
document.getElementById("calculateButton").innerText = "Calculate Cost";
        document.getElementById("organicTitle").innerText = "🌿 Organic Fertilizer Suggestions";
document.getElementById("organicLabel").innerText = "Select Organic Fertilizer:";
document.getElementById("organicType").options[0].text = "Select Fertilizer";
       document.getElementById("organicType").options[1].text = "Vermicompost";
document.getElementById("organicType").options[2].text = "Compost";
document.getElementById("organicType").options[3].text = "Farmyard Manure";
document.getElementById("organicType").options[4].text = "Neem Cake";
document.getElementById("organicType").options[5].text = "Green Manure";
        document.getElementById("calendarTitle").innerText = "📅 Smart Crop Calendar";
document.getElementById("calendarCropLabel").innerText = "Select Crop:";
       document.getElementById("sowingDateLabel").innerText = "🌱 Sowing / Planting Date:"; 
document.getElementById("calendarCrop").options[0].text = "Select Crop";
        // Soil Types and Suitable Crops - English
document.getElementById("soilCropTitle").innerText = "🌱 Soil Types & Suitable Crops";
document.getElementById("soilCropDescription").innerText = "Select your soil type to see suitable crops.";
document.getElementById("soilTypeLabel").innerText = "Select Soil Type:";

document.getElementById("soilDefault").innerText = "Select Soil Type";
document.getElementById("sandyOption").innerText = "Sandy Soil";
document.getElementById("clayOption").innerText = "Clay Soil";
document.getElementById("loamyOption").innerText = "Loamy Soil";
document.getElementById("siltyOption").innerText = "Silty Soil";
document.getElementById("blackOption").innerText = "Black Soil";
document.getElementById("redOption").innerText = "Red Soil";

document.getElementById("soilCropButton").innerText = "Find Suitable Crops";
    }
}
document.getElementById("language").addEventListener("change", changeLanguage);
function downloadReport() {
    const result = document.getElementById("result").innerText;

    if (!result.trim()) {
        alert("Please get a fertilizer recommendation first!");
        return;
    }

    const report = "SMART FERTI - FERTILIZER REPORT\n\n" + result;

    const blob = new Blob([report], { type: "text/plain" });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "Smart-Ferti-Report.txt";

    link.click();

    URL.revokeObjectURL(link.href);
}
function startVoiceInput(fieldId) {
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Voice input is not supported in this browser. Try Chrome.");
        return;
    }

    const recognition = new SpeechRecognition();

    const language = document.getElementById("language").value;
    recognition.lang = language === "te" ? "te-IN" : "en-IN";

    recognition.onresult = function(event) {
        let spokenText = event.results[0][0].transcript.trim();

    
const teluguCrops = {
    "వరి": "Rice",
    "మొక్కజొన్న": "Maize",
    "వేరుశెనగ": "Groundnut",
    "పత్తి": "Cotton",
    "మిరప": "Chilli",
    "టమాట": "Tomato",
    "గోధుమ": "Wheat",
    "చెరకు": "Sugarcane",
    "బంగాళాదుంప": "Potato",
    "ఉల్లిపాయ": "Onion",
    "వంకాయ": "Brinjal",
    "బెండకాయ": "Okra",
    "సోయాబీన్": "Soybean",
    "పొద్దుతిరుగుడు": "Sunflower",
    "ఆవాలు": "Mustard",
    "సజ్జలు": "Millet",
    "జొన్న": "Sorghum",
    "అరటి": "Banana",
    "మామిడి": "Mango",
    "కొబ్బరి": "Coconut",
    "పసుపు": "Turmeric",
    "అల్లం": "Ginger",
    "బొప్పాయి": "Papaya"
};

        if (fieldId === "crop") {
            spokenText = teluguCrops[spokenText] || spokenText;

            const cropField = document.getElementById("crop");
            const option = [...cropField.options].find(
                item => item.value.toLowerCase() === spokenText.toLowerCase()
            );

            if (option) {
                cropField.value = option.value;
            } else {
                alert("Crop not recognised. Please try again.");
            }
        }
    };

    recognition.onerror = function() {
        alert("Voice input failed. Please try again.");
    };

    recognition.start();
    console.log("Microphone started");
}
function previewCropImage(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select an image.");
        return;
    }

    const preview = document.getElementById("cropPreview");
    preview.src = URL.createObjectURL(file);
    preview.style.display = "block";
}

document.getElementById("cameraInput")
    .addEventListener("change", previewCropImage);

document.getElementById("uploadInput")
    .addEventListener("change", previewCropImage);
// Smart Ferti update
function updatePHScale() {
    const phInput = document.getElementById("ph");
    const ph = Number(phInput.value);
    const marker = document.getElementById("phMarker");
    const status = document.getElementById("phStatus");
    const advice = document.getElementById("phAdvice");
    const language = document.getElementById("language").value;
    const te = language === "te";

    if (phInput.value === "" || ph < 0 || ph > 14) {
        status.textContent = te
            ? "0 నుండి 14 మధ్య pH విలువను నమోదు చేయండి"
            : "Enter a pH value between 0 and 14";
        advice.textContent = "";
        marker.style.display = "none";
        return;
    }

    marker.style.display = "block";
    marker.style.left = (ph / 14 * 100) + "%";

    if (ph < 6.5) {
        status.textContent = te ? "తక్కువ – ఆమ్ల గుణం" : "Low – Acidic";
        advice.textContent = te
            ? "నేల ఆమ్ల గుణాన్ని కలిగి ఉంది. నేల పరీక్ష ఆధారంగా వ్యవసాయ సున్నాన్ని ఉపయోగించండి."
            : "Soil is acidic. Consider agricultural lime based on a soil test recommendation.";

    } else if (ph <= 7.5) {
        status.textContent = te ? "మధ్యస్థం – తటస్థ స్థితి" : "Medium – Near Neutral";
        advice.textContent = te
            ? "నేల pH దాదాపు తటస్థంగా ఉంది. సమతుల్య పోషకాల నిర్వహణతో నేల ఆరోగ్యాన్ని కాపాడండి."
            : "Soil pH is near neutral. Maintain soil health with balanced nutrient management.";

    } else {
        status.textContent = te ? "ఎక్కువ – క్షార గుణం" : "High – Alkaline";
        advice.textContent = te
            ? "నేల క్షార గుణాన్ని కలిగి ఉంది. నేల పరీక్షలో సోడిసిటీ నిర్ధారణ అయితేనే జిప్సమ్ ఉపయోగించండి. స్థానిక వ్యవసాయ నిపుణుల సలహా తీసుకోండి."
            : "Soil is alkaline. Consider gypsum only if a soil test confirms sodicity; seek local agricultural advice.";
    }
}
document.getElementById("ph").addEventListener("input", updatePHScale);
document.getElementById("language").addEventListener("change", updatePHScale);
// Smart Ferti Chatbot

function sendMessage() {
    const input = document.getElementById("chatInput");
    const messages = document.getElementById("chatMessages");
    const language = document.getElementById("language").value;
    const question = input.value.trim().toLowerCase();

    if (question === "") return;

    const te = language === "te";

    const userMessage = document.createElement("p");
    userMessage.textContent = "You: " + input.value;
    messages.appendChild(userMessage);

    const topics = [
        {
keys: ["nitrogen", "నైట్రోజన్", "నత్రజని"],
    en: "Nitrogen helps plants grow leaves and stems. It is important for healthy plant growth.",
    te: "నత్రజని మొక్కల ఆకులు మరియు కాండం పెరుగుదలకు సహాయపడుతుంది."
},
{
keys: ["vermicompost", "వర్మీ కంపోస్టు"],
    en: "Vermicompost is organic manure prepared using earthworms. It improves soil health.",
    te: "వానపాముల సహాయంతో తయారయ్యే సేంద్రియ ఎరువును వర్మీ కంపోస్టు అంటారు."
},
        {
            keys: ["rice", "వరి"],
            en: "Rice fertilizer needs depend on soil test results, crop variety and growth stage. Consult local agricultural guidance.",
            te: "వరి పంటకు ఎరువుల అవసరాలు నేల పరీక్ష, పంట రకం మరియు పెరుగుదల దశపై ఆధారపడి ఉంటాయి."
        },
        {
            keys: ["maize", "corn", "మొక్కజొన్న"],
            en: "Maize needs balanced nutrients, suitable sunlight and proper water management.",
            te: "మొక్కజొన్నకు సమతుల్య పోషకాలు, తగిన సూర్యకాంతి మరియు సరైన నీటి నిర్వహణ అవసరం."
        },
        {
            keys: ["cotton", "పత్తి"],
            en: "Cotton needs suitable soil, balanced nutrients and regular crop monitoring.",
            te: "పత్తి పంటకు అనుకూలమైన నేల, సమతుల్య పోషకాలు మరియు క్రమమైన పంట పరిశీలన అవసరం."
        },
        {
            keys: ["chilli", "chili", "మిరప"],
            en: "Chilli plants need proper drainage, balanced nutrients and regular monitoring for pests.",
            te: "మిరప మొక్కలకు మంచి నీటి పారుదల, సమతుల్య పోషకాలు మరియు పురుగుల పరిశీలన అవసరం."
        },
        {
            keys: ["tomato", "టమాట"],
            en: "Tomato plants need sunlight, suitable watering and balanced nutrients.",
            te: "టమాట మొక్కలకు సూర్యకాంతి, తగిన నీరు మరియు సమతుల్య పోషకాలు అవసరం."
        },
        {
            keys: ["groundnut", "వేరుశనగ"],
            en: "Groundnut grows best in suitable well-drained soil. Soil testing helps guide nutrient management.",
            te: "వేరుశనగ పంటకు మంచి నీటి పారుదల ఉన్న అనుకూల నేల అవసరం. నేల పరీక్ష పోషకాల నిర్వహణకు సహాయపడుతుంది."
        },
        {
            keys: ["wheat", "గోధుమ"],
            en: "Wheat needs suitable soil, balanced nutrients and proper irrigation.",
            te: "గోధుమ పంటకు అనుకూలమైన నేల, సమతుల్య పోషకాలు మరియు సరైన నీటి పారుదల అవసరం."
        },
        {
            keys: ["nitrogen", "నత్రజని"],
            en: "Nitrogen supports leafy and vegetative growth. Apply it according to soil testing and crop recommendations.",
            te: "నత్రజని ఆకులు మరియు మొక్క పెరుగుదలకు సహాయపడుతుంది. నేల పరీక్ష మరియు పంట సూచనల ప్రకారం ఉపయోగించండి."
        },
        {
            keys: ["phosphorus", "భాస్వరం"],
            en: "Phosphorus supports root development and energy transfer in plants.",
            te: "భాస్వరం వేర్ల పెరుగుదలకు మరియు మొక్కల శక్తి మార్పిడికి సహాయపడుతుంది."
        },
        {
            keys: ["potassium", "పొటాషియం"],
            en: "Potassium supports water regulation and general plant health.",
            te: "పొటాషియం నీటి నియంత్రణకు మరియు మొక్కల ఆరోగ్యానికి సహాయపడుతుంది."
        },
        {
            keys: ["yellow", "yellow leaves", "ఆకులు పసుపు"],
            en: "Yellow leaves can result from nutrient deficiencies, watering problems, pests or diseases. Inspect the plant and consider a soil test.",
            te: "ఆకులు పసుపు రంగులోకి మారడానికి పోషకాల లోపం, నీటి సమస్యలు, పురుగులు లేదా వ్యాధులు కారణం కావచ్చు."
        },
        {
            keys: ["soil ph", "ph value", "ph level", "నేల ph"],
            en: "Soil pH indicates how acidic or alkaline the soil is. A soil test helps determine suitable soil management.",
            te: "నేల pH అనేది నేల ఆమ్ల లేదా క్షార స్వభావాన్ని తెలియజేస్తుంది. నేల పరీక్ష సరైన నిర్వహణకు సహాయపడుతుంది."
        },
        {
            keys: ["soil", "నేల"],
            en: "Healthy soil needs suitable pH, organic matter, balanced nutrients and good drainage.",
            te: "ఆరోగ్యకరమైన నేలకు సరైన pH, సేంద్రియ పదార్థం, సమతుల్య పోషకాలు మరియు మంచి నీటి పారుదల అవసరం."
        },
        {
            keys: ["water", "irrigation", "నీరు", "నీటిపారుదల"],
            en: "Water crops according to soil moisture, crop stage and weather conditions. Avoid overwatering.",
            te: "నేల తేమ, పంట దశ మరియు వాతావరణ పరిస్థితులను బట్టి నీరు పెట్టండి. అధిక నీటిని నివారించండి."
        },
        {
            keys: ["organic farming", "సేంద్రియ వ్యవసాయం"],
            en: "Organic farming uses practices such as composting, crop rotation and organic matter management.",
            te: "సేంద్రియ వ్యవసాయంలో కంపోస్టు, పంట మార్పిడి మరియు సేంద్రియ పదార్థాల నిర్వహణ వంటి పద్ధతులు ఉపయోగిస్తారు."
        },
        {
            keys: ["vermicompost", "వర్మీ కంపోస్టు"],
            en: "Vermicompost is organic manure produced with the help of earthworms.",
            te: "వానపాముల సహాయంతో తయారయ్యే సేంద్రియ ఎరువును వర్మీ కంపోస్టు అంటారు."
        },
        {
            keys: ["compost", "కంపోస్టు"],
            en: "Compost is decomposed organic material that can improve soil structure and organic matter.",
            te: "కుళ్లిన సేంద్రియ పదార్థంతో తయారయ్యే కంపోస్టు నేల నిర్మాణాన్ని మరియు సేంద్రియ పదార్థాన్ని మెరుగుపరుస్తుంది."
        },
        {
            keys: ["crop disease", "plant disease", "వ్యాధి"],
            en: "Crop diseases may be caused by fungi, bacteria or viruses. Identify the symptoms carefully and consult an agricultural expert.",
            te: "పంట వ్యాధులు శిలీంధ్రాలు, బ్యాక్టీరియా లేదా వైరస్‌ల వల్ల రావచ్చు. లక్షణాలను పరిశీలించి వ్యవసాయ నిపుణుడిని సంప్రదించండి."
        },
        {
            keys: ["pest", "insects", "పురుగులు"],
            en: "Monitor crops regularly for pests. Identify the pest before choosing a suitable management method.",
            te: "పురుగుల కోసం పంటలను క్రమం తప్పకుండా పరిశీలించండి. నియంత్రణ పద్ధతిని ఎంచుకునే ముందు పురుగును గుర్తించండి."
        },
        {
            keys: ["sunlight", "సూర్యకాంతి"],
            en: "Sunlight helps plants perform photosynthesis and produce food for growth.",
            te: "సూర్యకాంతి మొక్కలు కిరణజన్య సంయోగక్రియ ద్వారా ఆహారాన్ని తయారు చేసుకోవడానికి సహాయపడుతుంది."
        },
        {
            keys: ["harvest", "పంట కోత"],
            en: "Harvest crops at the appropriate maturity stage. Timing depends on the crop variety and local conditions.",
            te: "పంట రకం మరియు స్థానిక పరిస్థితులను బట్టి సరైన పరిపక్వ దశలో పంట కోత చేయాలి."
        },
        {
            keys: ["crop rotation", "పంట మార్పిడి"],
            en: "Crop rotation means growing different crops in sequence on the same field. It can help maintain soil health.",
            te: "ఒకే పొలంలో వరుసగా వేర్వేరు పంటలు పండించడాన్ని పంట మార్పిడి అంటారు. ఇది నేల ఆరోగ్యాన్ని కాపాడటానికి సహాయపడుతుంది."
        },
        {
            keys: ["drainage", "నీటి పారుదల"],
            en: "Good drainage prevents excess water from remaining around plant roots.",
            te: "మంచి నీటి పారుదల మొక్కల వేర్ల దగ్గర అధిక నీరు నిల్వ ఉండకుండా సహాయపడుతుంది."
        },
        {
            keys: ["sugarcane", "చెరకు"],
            en: "Sugarcane needs suitable soil, adequate moisture and balanced nutrients throughout its growth.",
            te: "చెరకు పంటకు అనుకూలమైన నేల, తగిన తేమ మరియు సమతుల్య పోషకాలు అవసరం."
        },
        {
            keys: ["potato", "బంగాళాదుంప"],
            en: "Potato grows best with suitable soil, good drainage and appropriate irrigation.",
            te: "బంగాళాదుంపకు అనుకూలమైన నేల, మంచి నీటి పారుదల మరియు సరైన నీటి నిర్వహణ అవసరం."
        },
        {
            keys: ["onion", "ఉల్లిపాయ"],
            en: "Onion needs well-drained soil and careful water management.",
            te: "ఉల్లిపాయ పంటకు మంచి నీటి పారుదల ఉన్న నేల మరియు జాగ్రత్తైన నీటి నిర్వహణ అవసరం."
        },
        {
            keys: ["mango", "మామిడి"],
            en: "Mango trees need suitable sunlight, soil conditions and seasonal care.",
            te: "మామిడి చెట్లకు తగిన సూర్యకాంతి, నేల పరిస్థితులు మరియు కాలానుగుణ సంరక్షణ అవసరం."
        },
        {
            keys: ["coconut", "కొబ్బరి"],
            en: "Coconut palms need suitable growing conditions, moisture and balanced nutrients.",
            te: "కొబ్బరి చెట్లకు అనుకూలమైన పెరుగుదల పరిస్థితులు, తేమ మరియు సమతుల్య పోషకాలు అవసరం."
        },
        {
            keys: ["banana", "అరటి"],
            en: "Banana plants need regular moisture, suitable drainage and balanced nutrients.",
            te: "అరటి మొక్కలకు క్రమమైన తేమ, మంచి నీటి పారుదల మరియు సమతుల్య పోషకాలు అవసరం."
        },
        {
            keys: ["sunflower", "పొద్దుతిరుగుడు"],
            en: "Sunflower needs adequate sunlight and suitable soil moisture for healthy growth.",
            te: "పొద్దుతిరుగుడు పంటకు ఆరోగ్యకరమైన పెరుగుదల కోసం తగిన సూర్యకాంతి మరియు నేల తేమ అవసరం."
        }
    ];


const normalizedQuestion = question.replace(/\s+/g, "");

let match = topics.find(topic =>
    topic.keys.some(key =>
        normalizedQuestion.includes(key.replace(/\s+/g, ""))
    )
);

if (!match && (
    question.includes("నైట్రో") ||
    question.includes("నత్ర")
)) {
    match = topics[0];
}

    let answer = match
        ? (te ? match.te : match.en)
        : (te
            ? "క్షమించండి, ఈ ప్రశ్నకు సమాధానం ప్రస్తుతం అందుబాటులో లేదు. దయచేసి మరో వ్యవసాయ ప్రశ్న అడగండి."
            : "Sorry, I don't have an answer to this question yet. Please try another farming question.");

    const botMessage = document.createElement("p");
    botMessage.className = "bot-message";
    botMessage.textContent = "Smart Ferti: " + answer;
    messages.appendChild(botMessage);

    input.value = "";
    messages.scrollTop = messages.scrollHeight;
}
function startChatMic() {
    alert("Microphone button clicked!");
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Speech recognition is not supported!");
        alert("Voice input is not supported in this browser.");
        return;
    }

    const recognition = new SpeechRecognition();

    const language = document.getElementById("language").value;

recognition.lang = language === "te" ? "te-IN" : "en-IN";
recognition.maxAlternatives = 3;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = function(event) {
        document.getElementById("chatInput").value =
            event.results[0][0].transcript;
        sendMessage();
    };

    recognition.onerror = function() {
        alert("Microphone error. Please try again.");
    };

    recognition.start();
}
function calculateCost() {
    const quantity = Number(document.getElementById("fertilizerQuantity").value);
    const price = Number(document.getElementById("fertilizerPrice").value);
    const te = document.getElementById("language").value === "te";

    const result = document.getElementById("costResult");

    if (quantity <= 0 || price <= 0) {
        result.innerText = te
            ? "దయచేసి సరైన పరిమాణం మరియు ధర నమోదు చేయండి."
            : "Please enter a valid quantity and price.";
        return;
    }

    const total = quantity * price;

    result.innerText = te
        ? `మొత్తం ఖర్చు: ₹${total.toFixed(2)}`
        : `Total Cost: ₹${total.toFixed(2)}`;
}
function showOrganicSuggestion() {
    const type = document.getElementById("organicType").value;
    const te = document.getElementById("language").value === "te";
    const result = document.getElementById("organicResult");

    const suggestions = {
        vermicompost: {
            en: "Vermicompost is made with the help of earthworms. It adds organic matter and supports soil health.",
            te: "వానపాముల సహాయంతో తయారయ్యే వర్మీ కంపోస్టు నేలలో సేంద్రియ పదార్థాన్ని పెంచి నేల ఆరోగ్యానికి సహాయపడుతుంది."
        },
        compost: {
            en: "Compost is made from decomposed plant and kitchen waste. It improves soil structure and adds organic matter.",
            te: "మొక్కల వ్యర్థాలు మరియు వంటగది వ్యర్థాలు కుళ్లడం ద్వారా కంపోస్టు తయారవుతుంది. ఇది నేల నిర్మాణాన్ని మెరుగుపరుస్తుంది."
        },
        fym: {
            en: "Farmyard manure is prepared from animal dung and bedding materials. It adds organic matter to the soil.",
            te: "పశువుల పేడ మరియు పశువుల పాకలోని పదార్థాలతో తయారయ్యే ఎరువు నేలలో సేంద్రియ పదార్థాన్ని పెంచుతుంది."
        },
        neem: {
            en: "Neem cake is a by-product of neem seed processing. It is used as an organic soil amendment.",
            te: "వేప గింజల నుండి నూనె తీసిన తర్వాత మిగిలే పదార్థాన్ని వేప పిండి అంటారు. దీనిని సేంద్రియ నేల మెరుగుదల కోసం ఉపయోగిస్తారు."
        },
        green: {
            en: "Green manure crops are grown and incorporated into the soil. They add organic matter and can improve soil fertility.",
            te: "పచ్చిరొట్ట ఎరువు పంటలను పెంచి నేలలో కలపడం ద్వారా సేంద్రియ పదార్థం పెరుగుతుంది మరియు నేల సారవంతం మెరుగుపడుతుంది."
        }
    };

    if (!type) {
        result.innerHTML = "";
        return;
    }

    const item = suggestions[type];

    result.innerHTML = `
        <h3>${te ? "🌿 సేంద్రియ ఎరువు సమాచారం" : "🌿 Organic Fertilizer Information"}</h3>
        <p>${te ? item.te : item.en}</p>
    `;
}
function showCropCalendar() {
    const crop = document.getElementById("calendarCrop").value;
    const dateValue = document.getElementById("sowingDate").value;
    const te = document.getElementById("language").value === "te";
    const result = document.getElementById("calendarResult");

    if (!crop || !dateValue) {
        result.innerText = te
            ? "దయచేసి పంట మరియు విత్తే తేదీని ఎంచుకోండి."
            : "Please select a crop and sowing date.";
        return;
    }

    if (crop !== "Rice") {
        result.innerText = te
            ? "ఈ పంటకు క్యాలెండర్ ఇంకా అందుబాటులో లేదు."
            : "Calendar information for this crop is not available yet.";
        return;
    }

    const sowingDate = new Date(dateValue + "T00:00:00");

    const schedule = [
        { day: 0, en: "Sowing / planting and basal dose", te: "విత్తడం / నాటడం మరియు ప్రాథమిక ఎరువు వేయడం" },
        { day: 15, en: "Check leaves for pests and diseases", te: "ఆకులను చీడపీడలు మరియు తెగుళ్ల కోసం పరిశీలించండి" },
        { day: 30, en: "Check crop growth and nutrient needs", te: "పంట పెరుగుదల మరియు పోషక అవసరాలను పరిశీలించండి" },
        { day: 45, en: "Check leaves for pests and diseases", te: "ఆకులను చీడపీడలు మరియు తెగుళ్ల కోసం పరిశీలించండి" },
        { day: 60, en: "Check crop growth and nutrient needs", te: "పంట పెరుగుదల మరియు పోషక అవసరాలను పరిశీలించండి" },
        { day: 75, en: "Monitor crop maturity", te: "పంట పరిపక్వతను గమనించండి" },
        { day: 85, en: "Illustrative harvest date", te: "ఉదాహరణ కోత తేదీ" }
    ];

    const formatDate = (days) => {
        const date = new Date(sowingDate);
        date.setDate(date.getDate() + days);

        return date.toLocaleDateString(
            te ? "te-IN" : "en-IN",
            { day: "numeric", month: "short", year: "numeric" }
        );
    };

    result.innerHTML = `
        <h2>${te ? "వరి పంట క్యాలెండర్" : "Rice Crop Calendar"}</h2>

        <table style="width:100%; border-collapse:collapse; text-align:left;">
            <tr>
                <th style="padding:10px;">${te ? "తేదీ" : "Date"}</th>
                <th style="padding:10px;">${te ? "రోజు" : "Day"}</th>
                <th style="padding:10px;">${te ? "చేయవలసిన పని" : "What to do"}</th>
            </tr>

            ${schedule.map(item => `
                <tr>
                    <td style="padding:10px; border-top:1px solid #999;">
                        ${formatDate(item.day)}
                    </td>
                    <td style="padding:10px; border-top:1px solid #999;">
                        ${item.day}
                    </td>
                    <td style="padding:10px; border-top:1px solid #999;">
                        ${te ? item.te : item.en}
                    </td>
                </tr>
            `).join("")}
        </table>

        <p style="margin-top:15px;">
            ${te
                ? "గమనిక: ఇవి ఉదాహరణ తేదీలు మాత్రమే. పంట రకం మరియు స్థానిక పరిస్థితులను బట్టి మారవచ్చు."
                : "Note: These are illustrative dates only. Actual crop stages vary by variety and local conditions."}
        </p>
    `;


}

document.getElementById("soilCardInput").addEventListener("change", function () {
    const file = this.files[0];
    if (file) {
        const preview = document.getElementById("soilCardPreview");
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
    }
});
async function readSoilCard() {
    const file = document.getElementById("soilCardInput").files[0];
    const result = document.getElementById("ocrResult");

    if (!file) {
        alert("Please upload a Soil Health Card first.");
        return;
    }

    result.textContent = "Reading Soil Health Card...";

    try {
        const worker = await Tesseract.createWorker("eng");
        const { data: { text } } = await worker.recognize(file);
        console.log("OCR Extracted Text:", text);
        await worker.terminate();

        const numbers = text.match(/\d+(?:\.\d+)?\s*kg\/ha/gi);

        if (!numbers || numbers.length < 3) {
            result.textContent =
                "Could not identify all nutrient values. Please try a clearer image.";
            return;
        }

        const n = parseFloat(numbers[0]);
        const p = parseFloat(numbers[1]);
        const k = parseFloat(numbers[2]);

        const valuesLine = text.match(
            /\d+(?:\.\d+)?\s*kg\/ha.*$/im
        );

        if (!valuesLine) {
            result.textContent = "Please check the uploaded card.";
            return;
        }

        const remaining = valuesLine[0]
            .replace(/kg\/ha/gi, "")
            .match(/\d+(?:\.\d+)?/g);

        if (!remaining || remaining.length < 5) {
            result.textContent =
                "Could not identify pH and Organic Carbon. Please enter them manually.";
            return;
        }
let ph = Number(remaining[3]);
let organicCarbon = Number(remaining[4]);        // Correct missing decimal points from OCR
if (ph > 14 && ph <= 140) {
    ph = ph / 10;
}

if (organicCarbon >= 10 && organicCarbon <= 100) {
    organicCarbon = organicCarbon / 100;
}

if (document.getElementById("nitrogen").value === "")
    document.getElementById("nitrogen").value = n;

if (document.getElementById("phosphorus").value === "")
    document.getElementById("phosphorus").value = p;

if (document.getElementById("potassium").value === "")
    document.getElementById("potassium").value = k;

if (document.getElementById("ph").value === "")
    document.getElementById("ph").value = ph;

if (document.getElementById("organicCarbon").value === "")
    document.getElementById("organicCarbon").value = organicCarbon;
        result.textContent =
            "Values extracted. Please verify all five values before submitting.";

    } catch (error) {
        result.textContent = "OCR failed. Please try another image.";
        console.error(error);
    }
}
function showSoilCrops() {

    const soilType = document.getElementById("soilTypeSelect").value;
    const language = document.getElementById("language").value;
    const result = document.getElementById("soilCropResult");

    if (soilType === "") {
        result.innerHTML = language === "te"
            ? "దయచేసి నేల రకాన్ని ఎంచుకోండి."
            : "Please select a soil type.";
        return;
    }

    const crops = {
        sandy: {
            en: "Groundnut, Watermelon, Carrot, Millets",
}    const file = this.files[0];

    if (file) {
        const preview = document.getElementById("soilCardPreview");
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
    }
});
async function readSoilCard() {
    const file = document.getElementById("soilCardInput").files[0];
    const result = document.getElementById("ocrResult");

    if (!file) {
        alert("Please upload a Soil Health Card first.");
        return;
    }

    result.textContent = "Reading Soil Health Card...";

    try {
        const worker = await Tesseract.createWorker("eng");
        const { data: { text } } = await worker.recognize(file);
        console.log("OCR Extracted Text:", text);
        await worker.terminate();

        const numbers = text.match(/\d+(?:\.\d+)?\s*kg\/ha/gi);

        if (!numbers || numbers.length < 3) {
            result.textContent =
                "Could not identify all nutrient values. Please try a clearer image.";
            return;
        }

        const n = parseFloat(numbers[0]);
        const p = parseFloat(numbers[1]);
        const k = parseFloat(numbers[2]);

        const valuesLine = text.match(
            /\d+(?:\.\d+)?\s*kg\/ha.*$/im
        );

        if (!valuesLine) {
            result.textContent = "Please check the uploaded card.";
            return;
        }

        const remaining = valuesLine[0]
            .replace(/kg\/ha/gi, "")
            .match(/\d+(?:\.\d+)?/g);

        if (!remaining || remaining.length < 5) {
            result.textContent =
                "Could not identify pH and Organic Carbon. Please enter them manually.";
            return;
        }
let ph = Number(remaining[3]);
let organicCarbon = Number(remaining[4]);        // Correct missing decimal points from OCR
if (ph > 14 && ph <= 140) {
    ph = ph / 10;
}

if (organicCarbon >= 10 && organicCarbon <= 100) {
    organicCarbon = organicCarbon / 100;
}

if (document.getElementById("nitrogen").value === "")
    document.getElementById("nitrogen").value = n;

if (document.getElementById("phosphorus").value === "")
    document.getElementById("phosphorus").value = p;

if (document.getElementById("potassium").value === "")
    document.getElementById("potassium").value = k;

if (document.getElementById("ph").value === "")
    document.getElementById("ph").value = ph;

if (document.getElementById("organicCarbon").value === "")
    document.getElementById("organicCarbon").value = organicCarbon;
        result.textContent =
            "Values extracted. Please verify all five values before submitting.";

    } catch (error) {
        result.textContent = "OCR failed. Please try another image.";
        console.error(error);
    }
}
function showSoilCrops() {

    const soilType = document.getElementById("soilTypeSelect").value;
    const language = document.getElementById("language").value;
    const result = document.getElementById("soilCropResult");

    if (soilType === "") {
        result.innerHTML = language === "te"
            ? "దయచేసి నేల రకాన్ని ఎంచుకోండి."
            : "Please select a soil type.";
        return;
    }

    const crops = {
        sandy: {
            en: "Groundnut, Watermelon, Carrot, Millets",
            te: "వేరుశెనగ, పుచ్చకాయ, క్యారెట్, చిరుధాన్యాలు"
        },
        clay: {
            en: "Rice, Wheat, Pigeon Pea",
            te: "వరి, గోధుమ, కందులు"
        },
        loamy: {
            en: "Maize, Vegetables, Wheat, Pulses",
            te: "మొక్కజొన్న, కూరగాయలు, గోధుమ, పప్పుధాన్యాలు"
        },
        silty: {
            en: "Rice, Sugarcane, Vegetables",
            te: "వరి, చెరకు, కూరగాయలు"
        },
        black: {
            en: "Cotton, Sorghum, Soybean, Pigeon Pea",
            te: "పత్తి, జొన్న, సోయాబీన్, కందులు"
        },
        red: {
            en: "Groundnut, Millets, Pulses, Mango",
            te: "వేరుశెనగ, చిరుధాన్యాలు, పప్పుధాన్యాలు, మామిడి"
        }
    };

    const selectedCrops = crops[soilType];

    result.innerHTML = `
        <h3>${language === "te"
            ? "🌱 అనుకూలమైన పంటలు"
            : "🌱 Suitable Crops"}</h3>

        <p>${language === "te"
            ? selectedCrops.te
            : selectedCrops.en}</p>
    `;
}
