import swaggerJsdoc from "swagger-jsdoc"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const authRouteFile = path.resolve(__dirname, "../Route/authRoutes.js")
const userRouteFile = path.resolve(__dirname, "../Route/userRoutes.js")
const studentRouteFile = path.resolve(__dirname, "../Route/studentRoutes.js")
const discoveryRoutes = path.resolve(__dirname,"../Route/discoveryRoutes.js")
const aiRouteFile = path.resolve(__dirname, "../Route/aiRoutes.js")
const scholarshipRouteFile = path.resolve(__dirname, "../Route/scholarshipRoutes.js")
const eventRouteFile = path.resolve(__dirname, "../Route/eventRoutes.js")
const majorRouteFile = path.resolve(__dirname, "../Route/majorRoutes.js")
const savedUniversityRouteFile = path.resolve(__dirname, "../Route/savedUniversityRoutes.js")
const savedScholarshipRouteFile = path.resolve(__dirname, "../Route/savedScholarshipRoutes.js")
const savedEventRouteFile = path.resolve(__dirname, "../Route/savedEventRoutes.js")
const savedMajorRouteFile = path.resolve(__dirname, "../Route/savedMajorRoutes.js")

const newsletterRouteFile = path.resolve(__dirname, "../Route/newsletterRoutes.js")

const swaggerOptions = {
    definition: {
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT"
                }
            }
        },
        openapi: "3.0.0",
        info: {
            title: "EduPath Cambodia API",
            version: "1.0.0",
            description: "EduPath Cambodia Backend API Documentation"
        },
        servers: [
            {
                url: process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 5000}`
            }
        ]
    },
    apis: [
        authRouteFile,
        userRouteFile,
        studentRouteFile,
        discoveryRoutes,
        aiRouteFile,
        scholarshipRouteFile,
        eventRouteFile,
        majorRouteFile,
        savedUniversityRouteFile,
        savedScholarshipRouteFile,
        savedEventRouteFile,
        newsletterRouteFile,
        savedMajorRouteFile
    ]
}

const swaggerSpec = swaggerJsdoc(swaggerOptions)

console.log("Swagger detected paths:", Object.keys(swaggerSpec.paths || {}))

export default swaggerSpec
