
window.VRX_CONFIG = {
    firebase: {
        apiKey: "AIzaSyCNh9B8ESO0kNDWKuYNcOp1emULeFLp_UU",
        authDomain: "vrx-catalogo-87084.firebaseapp.com",
        projectId: "vrx-catalogo-87084",
        storageBucket: "vrx-catalogo-87084.firebasestorage.app",
        messagingSenderId: "334190289571",
        appId: "1:334190289571:web:dfd46224920311febc5516"
    },

    cloudinary: {
        cloudName: "nw5csm1w",
        presetPersonalizados: "vrx_personalizados" // preset "unsigned" para imágenes de clientes
    },

    cacheMinutos: 5,

    maxCamisasPedido: 10
};

window.vrxDB = new Promise(resolve => { window.__resolverVrxDB = resolve; });