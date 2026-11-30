
const MODEL_CLASS_URL = "./modelo_combustible.json.gz";
const MODEL_REG_URL = "./modelo_rendimiento.json.gz";

let classifier = null;
let regressor = null;

const form = document.getElementById("vehicle-form");
const button = document.getElementById("predict-button");
const statusMessage = document.getElementById("status-message");

const fuelResult = document.getElementById("fuel-result");
const efficiencyResult = document.getElementById("efficiency-result");

// Download and decompress a gzip model
async function loadCompressedModel(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Could not download ${url}. HTTP ${response.status}`
        );
    }

    if (!("DecompressionStream" in window)) {
        throw new Error(
            "Your browser does not support gzip decompression."
        );
    }

    const compressedData = await response.arrayBuffer();

    const decompressedStream = new Blob([compressedData])
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));

    const decompressedText = await new Response(
        decompressedStream
    ).text();

    return JSON.parse(decompressedText);
}

// Load both models
async function loadModels() {
    try {
        statusMessage.textContent =
            "Loading machine learning models... Please wait.";

        button.disabled = true;

        const [classificationData, regressionData] =
            await Promise.all([
                loadCompressedModel(MODEL_CLASS_URL),
                loadCompressedModel(MODEL_REG_URL)
            ]);

        classifier = classificationData;
        regressor = regressionData;

        statusMessage.textContent =
            "Models loaded successfully. You can make a prediction.";

        button.disabled = false;

    } catch (error) {
        console.error(error);

        statusMessage.textContent =
            "Error loading models: " + error.message;

        button.disabled = true;
    }
}

// Find the one-hot encoded feature index
function findCategoryIndex(categories, value) {
    return categories.findIndex(
        category =>
            category.toLowerCase() === value.trim().toLowerCase()
    );
}

// Build the feature vector used during training
function createFeatures(modelData, make, model, year) {

    const makeIndex = findCategoryIndex(
        modelData.categories_make,
        make
    );

    const modelIndex = findCategoryIndex(
        modelData.categories_model,
        model
    );

    const makeFeatures = modelData.categories_make.map(
        (_, index) => index === makeIndex ? 1 : 0
    );

    const modelFeatures = modelData.categories_model.map(
        (_, index) => index === modelIndex ? 1 : 0
    );

    return [
        ...makeFeatures,
        ...modelFeatures,
        year
    ];
}

// Evaluate one decision tree
function predictTree(tree, features) {

    let node = 0;

    while (tree.feature[node] >= 0) {

        const featureIndex = tree.feature[node];
        const threshold = tree.threshold[node];

        if (features[featureIndex] <= threshold) {
            node = tree.children_left[node];
        } else {
            node = tree.children_right[node];
        }
    }

    return tree.values[node];
}

// Classification: combine predictions from all trees
function predictFuel(modelData, features) {

    const classScores = modelData.classes.map(() => 0);

    for (const tree of modelData.trees) {

        const values = predictTree(tree, features);

        for (let i = 0; i < classScores.length; i++) {
            classScores[i] += values[i];
        }
    }

    let bestIndex = 0;

    for (let i = 1; i < classScores.length; i++) {
        if (classScores[i] > classScores[bestIndex]) {
            bestIndex = i;
        }
    }

    return modelData.classes[bestIndex];
}

// Regression: average the predictions from all trees
function predictEfficiency(modelData, features) {

    let total = 0;

    for (const tree of modelData.trees) {
        total += predictTree(tree, features);
    }

    return total / modelData.trees.length;
}

// Handle form submission
form.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!classifier || !regressor) {
        statusMessage.textContent =
            "Models are not ready yet. Please wait.";
        return;
    }

    const make = document.getElementById("make").value.trim();
    const model = document.getElementById("model").value.trim();
    const year = Number(document.getElementById("year").value);

    if (!make || !model || !Number.isInteger(year)) {
        statusMessage.textContent =
            "Please enter valid vehicle information.";
        return;
    }

    try {
        button.disabled = true;
        statusMessage.textContent = "Calculating prediction...";

        const classificationFeatures = createFeatures(
            classifier,
            make,
            model,
            year
        );

        const predictedFuel = predictFuel(
            classifier,
            classificationFeatures
        );

        fuelResult.textContent = predictedFuel;

        if (
            predictedFuel === "Gasoline" ||
            predictedFuel === "Diesel"
        ) {

            const regressionFeatures = createFeatures(
                regressor,
                make,
                model,
                year
            );

            const predictedEfficiency = predictEfficiency(
                regressor,
                regressionFeatures
            );

            efficiencyResult.textContent =
                predictedEfficiency.toFixed(2) + " km/L";

        } else {
            efficiencyResult.textContent = "Not applicable";
        }

        statusMessage.textContent =
            "Prediction completed successfully.";

    } catch (error) {
        console.error(error);

        statusMessage.textContent =
            "An error occurred during prediction.";

    } finally {
        button.disabled = false;
    }
});

// Start loading the models
loadModels();
