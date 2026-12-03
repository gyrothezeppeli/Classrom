-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ESTUDIANTE', 'DOCENTE', 'ADMIN', 'COORDINACION');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT,
    "telefono" TEXT,
    "role" "Role" NOT NULL DEFAULT 'ESTUDIANTE',
    "imagen" TEXT,
    "emailVerified" TIMESTAMP(3),
    "aprobado" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailVerificationToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailVerificationToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Docente" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cedulaIdentidad" TEXT,
    "especialidad" TEXT,
    "nivel" TEXT,
    "seccion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fechaContratacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Docente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Estudiante" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cedulaIdentidad" TEXT,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "salonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Estudiante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Salon" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "capacidad" INTEGER,
    "anioAcademico" TEXT NOT NULL DEFAULT '2024-2025',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Salon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocenteSalon" (
    "id" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocenteSalon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tarea" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "fechaEntrega" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'pendiente',
    "tipo" TEXT NOT NULL DEFAULT 'tarea',
    "recursos" TEXT,
    "objetivos" TEXT,
    "ponderacion" TEXT,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "salonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tarea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstudianteTarea" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "tareaId" TEXT NOT NULL,
    "visto" BOOLEAN NOT NULL DEFAULT false,
    "entregado" BOOLEAN NOT NULL DEFAULT false,
    "fechaVisto" TIMESTAMP(3),
    "fechaEntrega" TIMESTAMP(3),
    "calificacion" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EstudianteTarea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aviso" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "fecha" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL DEFAULT 'Única',
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstudianteAviso" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "avisoId" TEXT NOT NULL,
    "visto" BOOLEAN NOT NULL DEFAULT false,
    "fechaVisto" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstudianteAviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Material" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "enlace" TEXT,
    "fecha" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL DEFAULT 'Única',
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Material_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstudianteMaterial" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "visto" BOOLEAN NOT NULL DEFAULT false,
    "fechaVisto" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstudianteMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanEvaluacion" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "filas" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanEvaluacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EstudiantePlanEvaluacion" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "planEvaluacionId" TEXT NOT NULL,
    "calificacion" DOUBLE PRECISION,
    "visto" BOOLEAN NOT NULL DEFAULT false,
    "fechaVisto" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EstudiantePlanEvaluacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Horario" (
    "id" TEXT NOT NULL,
    "diaSemana" TEXT NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFin" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL DEFAULT 'A',
    "aula" TEXT,
    "anioAcademico" TEXT NOT NULL DEFAULT '2024-2025',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Horario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Asistencia" (
    "id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "docenteId" TEXT NOT NULL,
    "hora" TEXT,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asistencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AsistenciaEstudiante" (
    "id" TEXT NOT NULL,
    "asistenciaId" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "asistio" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AsistenciaEstudiante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Nota" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "materia" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "grado" TEXT NOT NULL,
    "seccion" TEXT NOT NULL,
    "periodo" TEXT NOT NULL DEFAULT '1er Lapso',
    "nota" DOUBLE PRECISION NOT NULL,
    "observacion" TEXT,
    "docenteId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Nota_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "EmailVerificationToken_userId_key" ON "EmailVerificationToken"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EmailVerificationToken_tokenHash_key" ON "EmailVerificationToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Docente_userId_key" ON "Docente"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Docente_cedulaIdentidad_key" ON "Docente"("cedulaIdentidad");

-- CreateIndex
CREATE INDEX "Docente_userId_idx" ON "Docente"("userId");

-- CreateIndex
CREATE INDEX "Docente_cedulaIdentidad_idx" ON "Docente"("cedulaIdentidad");

-- CreateIndex
CREATE INDEX "Docente_nivel_seccion_idx" ON "Docente"("nivel", "seccion");

-- CreateIndex
CREATE UNIQUE INDEX "Estudiante_userId_key" ON "Estudiante"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Estudiante_cedulaIdentidad_key" ON "Estudiante"("cedulaIdentidad");

-- CreateIndex
CREATE INDEX "Estudiante_userId_idx" ON "Estudiante"("userId");

-- CreateIndex
CREATE INDEX "Estudiante_cedulaIdentidad_idx" ON "Estudiante"("cedulaIdentidad");

-- CreateIndex
CREATE INDEX "Estudiante_nivel_grado_seccion_idx" ON "Estudiante"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Estudiante_salonId_idx" ON "Estudiante"("salonId");

-- CreateIndex
CREATE INDEX "Salon_nivel_idx" ON "Salon"("nivel");

-- CreateIndex
CREATE INDEX "Salon_grado_idx" ON "Salon"("grado");

-- CreateIndex
CREATE INDEX "Salon_seccion_idx" ON "Salon"("seccion");

-- CreateIndex
CREATE INDEX "Salon_anioAcademico_idx" ON "Salon"("anioAcademico");

-- CreateIndex
CREATE UNIQUE INDEX "Salon_nivel_grado_seccion_anioAcademico_key" ON "Salon"("nivel", "grado", "seccion", "anioAcademico");

-- CreateIndex
CREATE INDEX "DocenteSalon_docenteId_idx" ON "DocenteSalon"("docenteId");

-- CreateIndex
CREATE INDEX "DocenteSalon_salonId_idx" ON "DocenteSalon"("salonId");

-- CreateIndex
CREATE UNIQUE INDEX "DocenteSalon_docenteId_salonId_key" ON "DocenteSalon"("docenteId", "salonId");

-- CreateIndex
CREATE INDEX "Tarea_docenteId_idx" ON "Tarea"("docenteId");

-- CreateIndex
CREATE INDEX "Tarea_nivel_grado_seccion_idx" ON "Tarea"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Tarea_materia_idx" ON "Tarea"("materia");

-- CreateIndex
CREATE INDEX "Tarea_tipo_idx" ON "Tarea"("tipo");

-- CreateIndex
CREATE INDEX "Tarea_createdAt_idx" ON "Tarea"("createdAt");

-- CreateIndex
CREATE INDEX "Tarea_salonId_idx" ON "Tarea"("salonId");

-- CreateIndex
CREATE INDEX "EstudianteTarea_estudianteId_idx" ON "EstudianteTarea"("estudianteId");

-- CreateIndex
CREATE INDEX "EstudianteTarea_tareaId_idx" ON "EstudianteTarea"("tareaId");

-- CreateIndex
CREATE UNIQUE INDEX "EstudianteTarea_estudianteId_tareaId_key" ON "EstudianteTarea"("estudianteId", "tareaId");

-- CreateIndex
CREATE INDEX "Aviso_docenteId_idx" ON "Aviso"("docenteId");

-- CreateIndex
CREATE INDEX "Aviso_nivel_grado_seccion_idx" ON "Aviso"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Aviso_materia_idx" ON "Aviso"("materia");

-- CreateIndex
CREATE INDEX "Aviso_createdAt_idx" ON "Aviso"("createdAt");

-- CreateIndex
CREATE INDEX "EstudianteAviso_estudianteId_idx" ON "EstudianteAviso"("estudianteId");

-- CreateIndex
CREATE INDEX "EstudianteAviso_avisoId_idx" ON "EstudianteAviso"("avisoId");

-- CreateIndex
CREATE UNIQUE INDEX "EstudianteAviso_estudianteId_avisoId_key" ON "EstudianteAviso"("estudianteId", "avisoId");

-- CreateIndex
CREATE INDEX "Material_docenteId_idx" ON "Material"("docenteId");

-- CreateIndex
CREATE INDEX "Material_nivel_grado_seccion_idx" ON "Material"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Material_materia_idx" ON "Material"("materia");

-- CreateIndex
CREATE INDEX "Material_createdAt_idx" ON "Material"("createdAt");

-- CreateIndex
CREATE INDEX "EstudianteMaterial_estudianteId_idx" ON "EstudianteMaterial"("estudianteId");

-- CreateIndex
CREATE INDEX "EstudianteMaterial_materialId_idx" ON "EstudianteMaterial"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "EstudianteMaterial_estudianteId_materialId_key" ON "EstudianteMaterial"("estudianteId", "materialId");

-- CreateIndex
CREATE INDEX "PlanEvaluacion_docenteId_idx" ON "PlanEvaluacion"("docenteId");

-- CreateIndex
CREATE INDEX "PlanEvaluacion_nivel_grado_seccion_idx" ON "PlanEvaluacion"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "EstudiantePlanEvaluacion_estudianteId_idx" ON "EstudiantePlanEvaluacion"("estudianteId");

-- CreateIndex
CREATE INDEX "EstudiantePlanEvaluacion_planEvaluacionId_idx" ON "EstudiantePlanEvaluacion"("planEvaluacionId");

-- CreateIndex
CREATE UNIQUE INDEX "EstudiantePlanEvaluacion_estudianteId_planEvaluacionId_key" ON "EstudiantePlanEvaluacion"("estudianteId", "planEvaluacionId");

-- CreateIndex
CREATE INDEX "Horario_docenteId_idx" ON "Horario"("docenteId");

-- CreateIndex
CREATE INDEX "Horario_nivel_grado_seccion_idx" ON "Horario"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Horario_diaSemana_idx" ON "Horario"("diaSemana");

-- CreateIndex
CREATE INDEX "Horario_anioAcademico_idx" ON "Horario"("anioAcademico");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_estudianteId_idx" ON "PushSubscription"("estudianteId");

-- CreateIndex
CREATE INDEX "Asistencia_docenteId_idx" ON "Asistencia"("docenteId");

-- CreateIndex
CREATE INDEX "Asistencia_nivel_grado_seccion_idx" ON "Asistencia"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Asistencia_fecha_idx" ON "Asistencia"("fecha");

-- CreateIndex
CREATE INDEX "Asistencia_materia_idx" ON "Asistencia"("materia");

-- CreateIndex
CREATE UNIQUE INDEX "Asistencia_nivel_grado_seccion_materia_fecha_key" ON "Asistencia"("nivel", "grado", "seccion", "materia", "fecha");

-- CreateIndex
CREATE INDEX "AsistenciaEstudiante_asistenciaId_idx" ON "AsistenciaEstudiante"("asistenciaId");

-- CreateIndex
CREATE INDEX "AsistenciaEstudiante_estudianteId_idx" ON "AsistenciaEstudiante"("estudianteId");

-- CreateIndex
CREATE UNIQUE INDEX "AsistenciaEstudiante_asistenciaId_estudianteId_key" ON "AsistenciaEstudiante"("asistenciaId", "estudianteId");

-- CreateIndex
CREATE INDEX "Nota_estudianteId_idx" ON "Nota"("estudianteId");

-- CreateIndex
CREATE INDEX "Nota_docenteId_idx" ON "Nota"("docenteId");

-- CreateIndex
CREATE INDEX "Nota_nivel_grado_seccion_idx" ON "Nota"("nivel", "grado", "seccion");

-- CreateIndex
CREATE INDEX "Nota_materia_idx" ON "Nota"("materia");

-- CreateIndex
CREATE INDEX "Nota_periodo_idx" ON "Nota"("periodo");

-- CreateIndex
CREATE UNIQUE INDEX "Nota_estudianteId_materia_nivel_grado_seccion_periodo_key" ON "Nota"("estudianteId", "materia", "nivel", "grado", "seccion", "periodo");

-- AddForeignKey
ALTER TABLE "EmailVerificationToken" ADD CONSTRAINT "EmailVerificationToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Docente" ADD CONSTRAINT "Docente_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estudiante" ADD CONSTRAINT "Estudiante_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estudiante" ADD CONSTRAINT "Estudiante_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocenteSalon" ADD CONSTRAINT "DocenteSalon_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocenteSalon" ADD CONSTRAINT "DocenteSalon_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarea" ADD CONSTRAINT "Tarea_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tarea" ADD CONSTRAINT "Tarea_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteTarea" ADD CONSTRAINT "EstudianteTarea_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteTarea" ADD CONSTRAINT "EstudianteTarea_tareaId_fkey" FOREIGN KEY ("tareaId") REFERENCES "Tarea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aviso" ADD CONSTRAINT "Aviso_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteAviso" ADD CONSTRAINT "EstudianteAviso_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteAviso" ADD CONSTRAINT "EstudianteAviso_avisoId_fkey" FOREIGN KEY ("avisoId") REFERENCES "Aviso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Material" ADD CONSTRAINT "Material_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteMaterial" ADD CONSTRAINT "EstudianteMaterial_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudianteMaterial" ADD CONSTRAINT "EstudianteMaterial_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanEvaluacion" ADD CONSTRAINT "PlanEvaluacion_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudiantePlanEvaluacion" ADD CONSTRAINT "EstudiantePlanEvaluacion_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EstudiantePlanEvaluacion" ADD CONSTRAINT "EstudiantePlanEvaluacion_planEvaluacionId_fkey" FOREIGN KEY ("planEvaluacionId") REFERENCES "PlanEvaluacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Horario" ADD CONSTRAINT "Horario_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asistencia" ADD CONSTRAINT "Asistencia_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsistenciaEstudiante" ADD CONSTRAINT "AsistenciaEstudiante_asistenciaId_fkey" FOREIGN KEY ("asistenciaId") REFERENCES "Asistencia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsistenciaEstudiante" ADD CONSTRAINT "AsistenciaEstudiante_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Nota" ADD CONSTRAINT "Nota_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Nota" ADD CONSTRAINT "Nota_docenteId_fkey" FOREIGN KEY ("docenteId") REFERENCES "Docente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
