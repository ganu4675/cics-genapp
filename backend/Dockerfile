FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY target/genapp-1.0.0.jar app.jar
ENV GENAPP_FILE=/tmp/genapp.json
USER 10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
